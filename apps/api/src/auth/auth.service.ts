import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma, UserRole, UserStatus, VerificationTokenType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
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
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/auth.dto';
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

const BCRYPT_ROUNDS = 12;
const VERIFICATION_TTL_MS = 15 * 60 * 1000;
const REFRESH_TTL_FALLBACK_DAYS = 7;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(JWT_RUNTIME_SECRETS) private readonly secrets: JwtRuntimeSecrets,
    @Inject(VERIFICATION_CHANNEL_ADAPTER)
    private readonly verificationAdapter: VerificationChannelAdapter,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone?.trim() || null;

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ email }, ...(phone ? [{ phone }] : [])],
      },
      select: { id: true, email: true },
    });

    if (existing) {
      throw new ConflictException('An account with this email or phone already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email,
        phone,
        passwordHash,
        preferredLanguage: dto.preferredLanguage?.trim() || 'en',
        city: dto.city?.trim() || null,
        state: dto.state?.trim() || null,
      },
    });

    const code = await this.createVerificationToken(
      user.id,
      email,
      VerificationTokenType.EMAIL_VERIFY,
    );
    await this.verificationAdapter.sendEmailVerification({
      email: user.email,
      name: user.name,
      code,
    });

    return this.issueTokenPair(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || user.deletedAt !== null || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueTokenPair(user);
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
      });

      if (!user) {
        throw new UnauthorizedException('Account is inactive or no longer exists');
      }

      return this.issueTokenPairWithClient(tx, user, storedToken.familyId, storedToken.id);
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

  async requestVerification(userId: string): Promise<MessageResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, status: UserStatus.ACTIVE, deletedAt: null },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (user.emailVerifiedAt) {
      return { message: 'Email is already verified' };
    }

    const code = await this.createVerificationToken(
      user.id,
      user.email,
      VerificationTokenType.EMAIL_VERIFY,
    );
    await this.verificationAdapter.sendEmailVerification({
      email: user.email,
      name: user.name,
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
          type: VerificationTokenType.EMAIL_VERIFY,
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
    const user = await this.prisma.user.findFirst({
      where: { email, status: UserStatus.ACTIVE, deletedAt: null },
    });

    if (user) {
      const code = await this.createVerificationToken(
        user.id,
        email,
        VerificationTokenType.PASSWORD_RESET,
      );
      await this.verificationAdapter.sendPasswordReset({
        email: user.email,
        name: user.name,
        code,
      });
    }

    return {
      message:
        'If an account exists for that email, password reset instructions have been prepared.',
    };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<MessageResponseDto> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, status: UserStatus.ACTIVE, deletedAt: null },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired password reset code');
    }

    const tokenHash = this.hashToken(`${email}:${dto.code}`);
    const newPasswordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);

    await this.prisma.$transaction(async (tx) => {
      const token = await tx.verificationToken.findFirst({
        where: {
          userId: user.id,
          type: VerificationTokenType.PASSWORD_RESET,
          tokenHash,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
      });

      if (!token) {
        throw new BadRequestException('Invalid or expired password reset code');
      }

      await tx.verificationToken.update({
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

    return { message: 'Password updated successfully' };
  }

  private async issueTokenPair(user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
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
      role: UserRole;
      preferredLanguage: string;
      emailVerifiedAt: Date | null;
    },
    familyId: string,
    previousTokenId?: string,
  ): Promise<AuthResponseDto> {
    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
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
      role: user.role,
      preferredLanguage: user.preferredLanguage,
      emailVerified: Boolean(user.emailVerifiedAt),
    };

    return {
      accessToken,
      refreshToken,
      user: userSummary,
    };
  }

  private async createVerificationToken(
    userId: string,
    email: string,
    type: VerificationTokenType,
  ): Promise<string> {
    const code = randomInt(100000, 1000000).toString();
    const tokenHash = this.hashToken(`${email}:${code}`);

    await this.prisma.verificationToken.create({
      data: {
        userId,
        type,
        tokenHash,
        expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
      },
    });

    return code;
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
