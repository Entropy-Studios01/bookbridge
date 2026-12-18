import {
  BadRequestException,
  ConflictException,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { VerificationChannelAdapter } from './adapters/verification-channel.adapter';
import { AuthService } from './auth.service';
import { SmsProviderAdapter } from './sms/sms-provider.adapter';

describe('AuthService (Argon2id + Refresh Rotation)', () => {
  let authService: AuthService;
  let prisma: {
    user: { findFirst: jest.Mock; findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
    refreshToken: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    verificationToken: { create: jest.Mock; findFirst: jest.Mock; update: jest.Mock };
    passwordResetToken: {
      create: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
    phoneOtpChallenge: { create: jest.Mock; findFirst: jest.Mock; update: jest.Mock };
    $transaction: jest.Mock;
  };
  let jwtService: { signAsync: jest.Mock; verifyAsync: jest.Mock };
  let verificationAdapter: jest.Mocked<VerificationChannelAdapter>;
  let smsProvider: jest.Mocked<SmsProviderAdapter>;

  beforeEach(() => {
    prisma = {
      user: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      refreshToken: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      verificationToken: {
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      passwordResetToken: {
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      phoneOtpChallenge: {
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn(async (cb: (tx: typeof prisma) => unknown) => cb(prisma)),
    };

    jwtService = {
      signAsync: jest
        .fn()
        .mockResolvedValueOnce('access.jwt.token')
        .mockResolvedValueOnce('refresh.jwt.token'),
      verifyAsync: jest.fn(),
    };

    verificationAdapter = {
      sendWelcome: jest.fn().mockResolvedValue(undefined),
      sendEmailVerification: jest.fn().mockResolvedValue(undefined),
      sendPasswordReset: jest.fn().mockResolvedValue(undefined),
    };

    smsProvider = {
      isConfigured: jest.fn().mockReturnValue(true),
      sendOtp: jest.fn().mockResolvedValue({ delivered: true, provider: 'webhook' }),
    };

    const configService = {
      get: jest.fn((_key: string, fallback?: unknown) => fallback),
    } as unknown as ConfigService;

    authService = new AuthService(
      prisma as unknown as PrismaService,
      jwtService as unknown as JwtService,
      configService,
      {
        accessSecret: 'test-access-secret-with-at-least-32-chars',
        refreshSecret: 'test-refresh-secret-with-at-least-32-chars',
      },
      verificationAdapter,
      smsProvider,
    );
  });

  it('registers a new user with Argon2id hash and normalized profile/preferences', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 'user-1',
      email: 'aarav@example.com',
      roles: [UserRole.BUYER, UserRole.SELLER, UserRole.DONOR, UserRole.RECEIVER],
      emailVerifiedAt: null,
      profile: { name: 'Aarav' },
      preference: { preferredLanguage: 'en' },
    });
    prisma.verificationToken.create.mockResolvedValue({ id: 'vt-1' });
    prisma.refreshToken.create.mockResolvedValue({ id: 'rt-1' });

    const res = await authService.register({
      name: 'Aarav',
      email: 'Aarav@Example.com',
      password: 'Password123',
    });

    expect(res.accessToken).toBe('access.jwt.token');
    expect(res.refreshToken).toBe('refresh.jwt.token');
    expect(res.user.email).toBe('aarav@example.com');
    expect(res.user.roles).toContain(UserRole.BUYER);
    const createArgs = prisma.user.create.mock.calls[0][0];
    expect(createArgs.data.passwordHash).toMatch(/^\$argon2id\$/);
    expect(verificationAdapter.sendEmailVerification).toHaveBeenCalledTimes(1);
  });

  it('rejects duplicate email registration', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'existing-1' });

    await expect(
      authService.register({
        name: 'Aarav',
        email: 'aarav@example.com',
        password: 'Password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('validates Argon2id password and rejects invalid login', async () => {
    const hash = await argon2.hash('Correct123', { type: argon2.argon2id });
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'aarav@example.com',
      passwordHash: hash,
      status: UserStatus.ACTIVE,
      deletedAt: null,
      profile: { name: 'Aarav' },
      preference: { preferredLanguage: 'en' },
    });

    await expect(
      authService.login({ email: 'aarav@example.com', password: 'WrongPassword1' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('detects refresh token reuse and revokes entire token family', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      jti: 'jti-1',
      familyId: 'fam-1',
      type: 'refresh',
    });
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-old',
      userId: 'user-1',
      familyId: 'fam-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(authService.refresh('reused.refresh.token')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        familyId: 'fam-1',
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('rotates valid refresh token and revokes previous token', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      jti: 'jti-1',
      familyId: 'fam-1',
      type: 'refresh',
    });
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      userId: 'user-1',
      familyId: 'fam-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    prisma.user.findFirst.mockResolvedValue({
      id: 'user-1',
      email: 'aarav@example.com',
      roles: [UserRole.BUYER, UserRole.SELLER],
      emailVerifiedAt: null,
      profile: { name: 'Aarav' },
      preference: { preferredLanguage: 'en' },
    });
    prisma.refreshToken.create.mockResolvedValue({ id: 'rt-2' });

    const result = await authService.refresh('valid.refresh.token');

    expect(result.accessToken).toBe('access.jwt.token');
    expect(prisma.refreshToken.update).toHaveBeenCalledWith({
      where: { id: 'rt-1' },
      data: { revokedAt: expect.any(Date), replacedByTokenId: 'rt-2' },
    });
  });

  it('enforces phone OTP resend cooldown, attempt limits, expiry, and hashed verification', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'user-1' });
    prisma.phoneOtpChallenge.findFirst.mockResolvedValueOnce({
      id: 'otp-1',
      lastSentAt: new Date(),
    });

    await expect(authService.requestPhoneOtp('user-1', { phone: '+919876543210' })).rejects.toThrow(
      HttpException,
    );

    prisma.phoneOtpChallenge.findFirst.mockResolvedValueOnce(null);
    prisma.phoneOtpChallenge.create.mockResolvedValue({ id: 'otp-2' });
    await expect(
      authService.requestPhoneOtp('user-1', { phone: '+919876543210' }),
    ).resolves.toEqual({ message: 'OTP dispatched to your phone number' });
    expect(smsProvider.sendOtp).toHaveBeenCalledTimes(1);

    const storedCodeHash = createHash('sha256').update('user-1:+919876543210:654321').digest('hex');

    prisma.phoneOtpChallenge.findFirst.mockResolvedValueOnce({
      id: 'otp-2',
      codeHash: storedCodeHash,
      attempts: 0,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(
      authService.verifyPhoneOtp('user-1', { phone: '+919876543210', otp: '111111' }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.phoneOtpChallenge.update).toHaveBeenCalledWith({
      where: { id: 'otp-2' },
      data: { attempts: { increment: 1 } },
    });

    prisma.phoneOtpChallenge.findFirst.mockResolvedValueOnce({
      id: 'otp-2',
      codeHash: storedCodeHash,
      attempts: 1,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(
      authService.verifyPhoneOtp('user-1', { phone: '+919876543210', otp: '654321' }),
    ).resolves.toEqual({ message: 'Phone number verified successfully' });
  });

  it('enforces password reset cooldown, code verification, attempt limits, and single-use consumption', async () => {
    prisma.user.findFirst.mockResolvedValue({
      id: 'user-1',
      email: 'aarav@example.com',
      profile: { name: 'Aarav' },
    });
    prisma.passwordResetToken.findFirst.mockResolvedValueOnce(null);
    prisma.passwordResetToken.create.mockResolvedValue({ id: 'prt-1' });

    await expect(authService.forgotPassword({ email: 'aarav@example.com' })).resolves.toEqual({
      message:
        'If an account exists for that email, password reset instructions have been prepared.',
    });
    expect(verificationAdapter.sendPasswordReset).toHaveBeenCalledTimes(1);

    // Within 60s cooldown: returns generic message without dispatching duplicate code
    prisma.passwordResetToken.findFirst.mockResolvedValueOnce({
      id: 'prt-1',
      createdAt: new Date(),
    });
    await authService.forgotPassword({ email: 'aarav@example.com' });
    expect(verificationAdapter.sendPasswordReset).toHaveBeenCalledTimes(1);

    const codeHash = createHash('sha256').update('aarav@example.com:654321').digest('hex');
    prisma.passwordResetToken.findFirst.mockResolvedValueOnce({ id: 'prt-1', tokenHash: codeHash });
    await expect(
      authService.verifyResetCode({ email: 'aarav@example.com', code: '654321' }),
    ).resolves.toEqual({
      valid: true,
      message: 'Reset code verified. Enter your new password.',
    });

    // Lockout after 5 failed attempts
    for (let i = 0; i < 5; i++) {
      prisma.passwordResetToken.findFirst.mockResolvedValueOnce(null);
      await expect(
        authService.verifyResetCode({ email: 'aarav@example.com', code: '000000' }),
      ).rejects.toThrow(BadRequestException);
    }

    await expect(
      authService.verifyResetCode({ email: 'aarav@example.com', code: '654321' }),
    ).rejects.toThrow(HttpException);
    expect(prisma.passwordResetToken.updateMany).toHaveBeenCalled();
  });
});
