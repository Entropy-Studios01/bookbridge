import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma, UserRole, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomInt, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import {
  VERIFICATION_CHANNEL_ADAPTER,
  VerificationChannelAdapter,
} from './adapters/verification-channel.adapter';
import {
  AuthResponseDto,
  AuthUserSummaryDto,
  ForgotPasswordDto,
  LoginDto,
  MessageResponseDto,
  RegisterDto,
  RequestPhoneOtpDto,
  ResetPasswordDto,
  VerifyEmailDto,
  VerifyPhoneOtpDto,
  VerifyResetCodeDto,
  VerifyResetCodeResponseDto,
} from './dto/auth.dto';
import { SMS_PROVIDER_ADAPTER, SmsProviderAdapter } from './sms/sms-provider.adapter';
import {
  AccessTokenPayload,
  JWT_RUNTIME_SECRETS,
  JwtRuntimeSecrets,
} from './strategies/jwt.strategy';

interface RefreshTokenPayload {
  sub: string;
  jti: string;
  familyId: string;
  type: 'refresh';
}

const VERIFICATION_TTL_MS = 15 * 60 * 1000;
const REFRESH_TTL_FALLBACK_DAYS = 7;

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

@Injectable()
export class AuthService {
  private readonly resetAttemptTracker = new Map<string, { attempts: number; resetAt: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(JWT_RUNTIME_SECRETS) private readonly secrets: JwtRuntimeSecrets,
    @Inject(VERIFICATION_CHANNEL_ADAPTER)
    private readonly verificationAdapter: VerificationChannelAdapter,
    @Optional()
    @Inject(SMS_PROVIDER_ADAPTER)
    private readonly smsProvider?: SmsProviderAdapter,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone?.trim() || null;

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ email }, ...(phone ? [{ phone }] : [])],
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('An account with this email or phone already exists');
    }

    const passwordHash = await argon2.hash(dto.password, ARGON2_OPTIONS);
    const name = dto.name.trim();
    const preferredLanguage = dto.preferredLanguage?.trim() || 'en';

    const { user, code } = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          phone,
          passwordHash,
          roles: [UserRole.BUYER, UserRole.SELLER, UserRole.DONOR, UserRole.RECEIVER],
          profile: {
            create: {
              name,
              city: dto.city?.trim() || null,
              state: dto.state?.trim() || null,
            },
          },
          preference: {
            create: {
              preferredLanguage,
            },
          },
          wishlist: {
            create: {},
          },
        },
        include: {
          profile: true,
          preference: true,
        },
      });

      const verificationCode = randomInt(100000, 1000000).toString();
      await tx.verificationToken.create({
        data: {
          userId: createdUser.id,
          tokenHash: this.hashToken(`${email}:${verificationCode}`),
          expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
        },
      });

      return { user: createdUser, code: verificationCode };
    });

    if (typeof this.verificationAdapter.sendWelcome === 'function') {
      await this.verificationAdapter.sendWelcome({
        email: user.email,
        name: user.profile?.name ?? name,
      });
    }

    await this.verificationAdapter.sendEmailVerification({
      email: user.email,
      name: user.profile?.name ?? name,
      code,
    });

    return this.issueTokenPair({
      id: user.id,
      name: user.profile?.name ?? name,
      email: user.email,
      roles: user.roles,
      preferredLanguage: user.preference?.preferredLanguage ?? preferredLanguage,
      emailVerifiedAt: user.emailVerifiedAt,
    });
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { profile: true, preference: true },
    });

    if (!user || user.deletedAt !== null || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await argon2.verify(user.passwordHash, dto.password).catch(() => false);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueTokenPair({
      id: user.id,
      name: user.profile?.name ?? 'Reader',
      email: user.email,
      roles: user.roles,
      preferredLanguage: user.preference?.preferredLanguage ?? 'en',
      emailVerifiedAt: user.emailVerifiedAt,
    });
  }

  async refresh(refreshToken: string): Promise<AuthResponseDto> {
    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken, {
        secret: this.secrets.refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh' || !payload.sub || !payload.familyId) {
      throw new UnauthorizedException('Invalid refresh token payload');
    }

    const tokenHash = this.hashToken(refreshToken);

    return this.prisma.$transaction(async (tx) => {
      const storedToken = await tx.refreshToken.findUnique({
        where: { tokenHash },
      });

      if (!storedToken || storedToken.userId !== payload.sub) {
        throw new UnauthorizedException('Refresh token is not recognized');
      }

      if (storedToken.revokedAt !== null) {
        await tx.refreshToken.updateMany({
          where: {
            userId: storedToken.userId,
            familyId: storedToken.familyId,
            revokedAt: null,
          },
          data: { revokedAt: new Date() },
        });
        throw new UnauthorizedException('Refresh token reuse detected');
      }

      if (storedToken.expiresAt <= new Date()) {
        throw new UnauthorizedException('Refresh token has expired');
      }

      const user = await tx.user.findFirst({
        where: {
          id: storedToken.userId,
          status: UserStatus.ACTIVE,
          deletedAt: null,
        },
        include: { profile: true, preference: true },
      });

      if (!user) {
        throw new UnauthorizedException('Account is inactive or no longer exists');
      }

      return this.issueTokenPairWithClient(
        tx,
        {
          id: user.id,
          name: user.profile?.name ?? 'Reader',
          email: user.email,
          roles: user.roles,
          preferredLanguage: user.preference?.preferredLanguage ?? 'en',
          emailVerifiedAt: user.emailVerifiedAt,
        },
        storedToken.familyId,
        storedToken.id,
      );
    });
  }

  async logout(refreshToken: string, userId: string): Promise<MessageResponseDto> {
    const tokenHash = this.hashToken(refreshToken);

    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash,
        userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    return { message: 'Logged out successfully' };
  }

  async logoutAll(userId: string): Promise<MessageResponseDto> {
    await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    return { message: 'All active sessions revoked' };
  }

  async requestPhoneOtp(userId: string, dto: RequestPhoneOtpDto): Promise<MessageResponseDto> {
    const phone = dto.phone.trim();
    const user = await this.prisma.user.findFirst({
      where: { id: userId, status: UserStatus.ACTIVE, deletedAt: null },
      select: { id: true },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const cooldownSeconds =
      Number(this.configService.get<number>('OTP_RESEND_COOLDOWN_SECONDS', 60)) || 60;
    const expiryMinutes = Number(this.configService.get<number>('OTP_EXPIRY_MINUTES', 10)) || 10;
    const maxAttempts = Number(this.configService.get<number>('OTP_MAX_ATTEMPTS', 5)) || 5;

    const latest = await this.prisma.phoneOtpChallenge.findFirst({
      where: { userId, phone, verifiedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (latest) {
      const elapsedSec = (Date.now() - latest.lastSentAt.getTime()) / 1000;
      if (elapsedSec < cooldownSeconds) {
        const waitSec = Math.ceil(cooldownSeconds - elapsedSec);
        throw new HttpException(
          `Please wait ${waitSec} seconds before requesting another OTP`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    if (!this.smsProvider) {
      throw new BadRequestException('SMS service is unavailable');
    }

    const otp = randomInt(100000, 1000000).toString();
    const codeHash = this.hashToken(`${userId}:${phone}:${otp}`);
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    // Send OTP before/or commit carefully; if SMS provider is unconfigured it fails closed with 503.
    await this.smsProvider.sendOtp({
      phone,
      message: `Your BOOKBRIDGE verification code is ${otp}. Valid for ${expiryMinutes} minutes.`,
    });

    await this.prisma.phoneOtpChallenge.create({
      data: {
        userId,
        phone,
        codeHash,
        maxAttempts,
        expiresAt,
      },
    });

    return { message: 'OTP dispatched to your phone number' };
  }

  async verifyPhoneOtp(userId: string, dto: VerifyPhoneOtpDto): Promise<MessageResponseDto> {
    const phone = dto.phone.trim();
    const challenge = await this.prisma.phoneOtpChallenge.findFirst({
      where: {
        userId,
        phone,
        verifiedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge) {
      throw new BadRequestException('No active OTP challenge found for this phone number');
    }

    if (challenge.expiresAt < new Date()) {
      throw new BadRequestException('OTP has expired. Please request a new code.');
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      throw new HttpException(
        'Maximum OTP verification attempts exceeded. Request a new code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const providedHash = this.hashToken(`${userId}:${phone}:${dto.otp.trim()}`);
    if (providedHash !== challenge.codeHash) {
      await this.prisma.phoneOtpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid OTP code');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.phoneOtpChallenge.update({
        where: { id: challenge.id },
        data: { verifiedAt: new Date() },
      });
      await tx.user.update({
        where: { id: userId },
        data: {
          phone,
          phoneVerifiedAt: new Date(),
        },
      });
    });

    return { message: 'Phone number verified successfully' };
  }

  async requestVerification(userId: string): Promise<MessageResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, status: UserStatus.ACTIVE, deletedAt: null },
      include: { profile: true },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (user.emailVerifiedAt) {
      return { message: 'Email is already verified' };
    }

    const code = randomInt(100000, 1000000).toString();
    await this.prisma.verificationToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(`${user.email}:${code}`),
        expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
      },
    });

    await this.verificationAdapter.sendEmailVerification({
      email: user.email,
      name: user.profile?.name ?? 'Reader',
      code,
    });

    return { message: 'Verification instructions have been prepared' };
  }

  async verifyEmail(dto: VerifyEmailDto): Promise<MessageResponseDto> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null, status: UserStatus.ACTIVE },
    });

    if (!user) {
      throw new BadRequestException('Invalid verification code or email');
    }

    const tokenHash = this.hashToken(`${email}:${dto.code}`);

    await this.prisma.$transaction(async (tx) => {
      const token = await tx.verificationToken.findFirst({
        where: {
          userId: user.id,
          tokenHash,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
      });

      if (!token) {
        throw new BadRequestException('Invalid or expired verification code');
      }

      await tx.verificationToken.update({
        where: { id: token.id },
        data: { usedAt: new Date() },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      });
    });

    return { message: 'Email verified successfully' };
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<MessageResponseDto> {
    const email = dto.email.trim().toLowerCase();
    const cooldownSeconds =
      Number(this.configService.get<number>('OTP_RESEND_COOLDOWN_SECONDS', 60)) || 60;

    const user = await this.prisma.user.findFirst({
      where: { email, status: UserStatus.ACTIVE, deletedAt: null },
      include: { profile: true },
    });

    if (user) {
      const latestToken =
        typeof this.prisma.passwordResetToken.findFirst === 'function'
          ? await this.prisma.passwordResetToken.findFirst({
              where: { userId: user.id, usedAt: null },
              orderBy: { createdAt: 'desc' },
              select: { id: true, createdAt: true },
            })
          : null;

      const withinCooldown =
        latestToken && (Date.now() - latestToken.createdAt.getTime()) / 1000 < cooldownSeconds;

      if (!withinCooldown) {
        if (typeof this.prisma.passwordResetToken.updateMany === 'function') {
          await this.prisma.passwordResetToken.updateMany({
            where: { userId: user.id, usedAt: null },
            data: { usedAt: new Date() },
          });
        }

        const code = randomInt(100000, 1000000).toString();
        await this.prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: this.hashToken(`${email}:${code}`),
            expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
          },
        });

        this.resetAttemptTracker.delete(email);

        await this.verificationAdapter.sendPasswordReset({
          email: user.email,
          name: user.profile?.name ?? 'Reader',
          code,
        });
      }
    }

    return {
      message:
        'If an account exists for that email, password reset instructions have been prepared.',
    };
  }

  async verifyResetCode(dto: VerifyResetCodeDto): Promise<VerifyResetCodeResponseDto> {
    const email = dto.email.trim().toLowerCase();
    this.assertResetAttemptsRemaining(email);

    const user = await this.prisma.user.findFirst({
      where: { email, status: UserStatus.ACTIVE, deletedAt: null },
      select: { id: true },
    });

    if (!user) {
      await this.recordFailedResetAttempt(email);
      throw new BadRequestException('Invalid or expired password reset code');
    }

    const tokenHash = this.hashToken(`${email}:${dto.code.trim()}`);
    const token = await this.prisma.passwordResetToken.findFirst({
      where: {
        userId: user.id,
        tokenHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });

    if (!token) {
      await this.recordFailedResetAttempt(email, user.id);
      throw new BadRequestException('Invalid or expired password reset code');
    }

    return {
      valid: true,
      message: 'Reset code verified. Enter your new password.',
    };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<MessageResponseDto> {
    const email = dto.email.trim().toLowerCase();
    this.assertResetAttemptsRemaining(email);

    const user = await this.prisma.user.findFirst({
      where: { email, status: UserStatus.ACTIVE, deletedAt: null },
    });

    if (!user) {
      await this.recordFailedResetAttempt(email);
      throw new BadRequestException('Invalid or expired password reset code');
    }

    const tokenHash = this.hashToken(`${email}:${dto.code.trim()}`);
    const newPasswordHash = await argon2.hash(dto.newPassword, ARGON2_OPTIONS);

    try {
      await this.prisma.$transaction(async (tx) => {
        const token = await tx.passwordResetToken.findFirst({
          where: {
            userId: user.id,
            tokenHash,
            usedAt: null,
            expiresAt: { gt: new Date() },
          },
        });

        if (!token) {
          throw new BadRequestException('Invalid or expired password reset code');
        }

        await tx.passwordResetToken.update({
          where: { id: token.id },
          data: { usedAt: new Date() },
        });

        await tx.user.update({
          where: { id: user.id },
          data: { passwordHash: newPasswordHash },
        });

        await tx.refreshToken.updateMany({
          where: { userId: user.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      });
    } catch (error) {
      if (error instanceof BadRequestException) {
        await this.recordFailedResetAttempt(email, user.id);
      }
      throw error;
    }

    this.resetAttemptTracker.delete(email);
    return { message: 'Password updated successfully' };
  }

  private assertResetAttemptsRemaining(email: string): void {
    const maxAttempts = Number(this.configService.get<number>('OTP_MAX_ATTEMPTS', 5)) || 5;
    const entry = this.resetAttemptTracker.get(email);
    if (!entry) return;
    if (Date.now() > entry.resetAt) {
      this.resetAttemptTracker.delete(email);
      return;
    }
    if (entry.attempts >= maxAttempts) {
      throw new HttpException(
        'Too many invalid reset code attempts. Please request a new reset code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async recordFailedResetAttempt(email: string, userId?: string): Promise<void> {
    const maxAttempts = Number(this.configService.get<number>('OTP_MAX_ATTEMPTS', 5)) || 5;
    const now = Date.now();
    const current = this.resetAttemptTracker.get(email);
    const nextAttempts = current && now <= current.resetAt ? current.attempts + 1 : 1;
    this.resetAttemptTracker.set(email, {
      attempts: nextAttempts,
      resetAt: current && now <= current.resetAt ? current.resetAt : now + VERIFICATION_TTL_MS,
    });

    if (this.resetAttemptTracker.size > 1000) {
      for (const [key, val] of this.resetAttemptTracker.entries()) {
        if (now > val.resetAt) this.resetAttemptTracker.delete(key);
      }
    }

    if (
      nextAttempts >= maxAttempts &&
      userId &&
      typeof this.prisma.passwordResetToken.updateMany === 'function'
    ) {
      await this.prisma.passwordResetToken.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: new Date() },
      });
    }
  }

  private async issueTokenPair(user: {
    id: string;
    name: string;
    email: string;
    roles: UserRole[];
    preferredLanguage: string;
    emailVerifiedAt: Date | null;
  }): Promise<AuthResponseDto> {
    return this.prisma.$transaction((tx) => this.issueTokenPairWithClient(tx, user, randomUUID()));
  }

  private async issueTokenPairWithClient(
    tx: Prisma.TransactionClient,
    user: {
      id: string;
      name: string;
      email: string;
      roles: UserRole[];
      preferredLanguage: string;
      emailVerifiedAt: Date | null;
    },
    familyId: string,
    previousTokenId?: string,
  ): Promise<AuthResponseDto> {
    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      type: 'access',
    };

    const refreshJti = randomUUID();
    const refreshPayload: RefreshTokenPayload = {
      sub: user.id,
      jti: refreshJti,
      familyId,
      type: 'refresh',
    };

    const accessExpiresIn = this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');
    const refreshExpiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: this.secrets.accessSecret,
        expiresIn: accessExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}` | number,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.secrets.refreshSecret,
        expiresIn: refreshExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}` | number,
      }),
    ]);

    const newRecord = await tx.refreshToken.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: this.computeRefreshExpiry(refreshExpiresIn),
      },
    });

    if (previousTokenId) {
      await tx.refreshToken.update({
        where: { id: previousTokenId },
        data: {
          revokedAt: new Date(),
          replacedByTokenId: newRecord.id,
        },
      });
    }

    const userSummary: AuthUserSummaryDto = {
      id: user.id,
      name: user.name,
      email: user.email,
      roles: user.roles,
      preferredLanguage: user.preferredLanguage,
      emailVerified: Boolean(user.emailVerifiedAt),
    };

    return {
      accessToken,
      refreshToken,
      user: userSummary,
    };
  }

  private hashToken(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private computeRefreshExpiry(expiresIn: string): Date {
    const match = /^(\d+)([smhd])$/.exec(expiresIn.trim());
    if (!match) {
      return new Date(Date.now() + REFRESH_TTL_FALLBACK_DAYS * 24 * 60 * 60 * 1000);
    }
    const amount = Number(match[1]);
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    return new Date(Date.now() + amount * multipliers[match[2]]);
  }
}
