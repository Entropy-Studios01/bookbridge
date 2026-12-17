import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { randomBytes } from 'crypto';
import {
  ConsoleVerificationAdapter,
  VERIFICATION_CHANNEL_ADAPTER,
} from './adapters/verification-channel.adapter';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ConfigurableSmsProviderAdapter, SMS_PROVIDER_ADAPTER } from './sms/sms-provider.adapter';
import { JWT_RUNTIME_SECRETS, JwtRuntimeSecrets, JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' }), JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    {
      provide: JWT_RUNTIME_SECRETS,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): JwtRuntimeSecrets => {
        const logger = new Logger('AuthModule');
        const access = configService.get<string>('JWT_ACCESS_SECRET');
        const refresh = configService.get<string>('JWT_REFRESH_SECRET');

        const isPlaceholder = (val?: string) =>
          !val || val.trim().length < 32 || val.includes('replace-with-');

        if (isPlaceholder(access) || isPlaceholder(refresh)) {
          logger.warn(
            'JWT secrets not set in environment; generated ephemeral process-local secrets for dev/test.',
          );
          return {
            accessSecret: randomBytes(32).toString('hex'),
            refreshSecret: randomBytes(32).toString('hex'),
          };
        }

        return {
          accessSecret: access!,
          refreshSecret: refresh!,
        };
      },
    },
    ConsoleVerificationAdapter,
    {
      provide: VERIFICATION_CHANNEL_ADAPTER,
      useExisting: ConsoleVerificationAdapter,
    },
    ConfigurableSmsProviderAdapter,
    {
      provide: SMS_PROVIDER_ADAPTER,
      useExisting: ConfigurableSmsProviderAdapter,
    },
    JwtStrategy,
    AuthService,
  ],
  exports: [AuthService, JWT_RUNTIME_SECRETS],
})
export class AuthModule {}
