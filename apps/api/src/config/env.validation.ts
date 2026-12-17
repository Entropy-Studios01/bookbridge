import { plainToInstance, Type } from 'class-transformer';
import {
  IsBooleanString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';

export enum NodeEnvironment {
  Development = 'development',
  Test = 'test',
  Staging = 'staging',
  Production = 'production',
}

export class EnvironmentVariables {
  @IsEnum(NodeEnvironment)
  @IsOptional()
  NODE_ENV: NodeEnvironment = NodeEnvironment.Development;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  @IsOptional()
  PORT = 4000;

  @IsString()
  @IsOptional()
  API_PREFIX = 'api/v1';

  @IsString()
  @IsOptional()
  APP_URL = 'http://localhost:3000';

  @IsString()
  @IsOptional()
  CORS_ORIGINS = 'http://localhost:3000';

  @IsString()
  @IsOptional()
  LOG_FORMAT = 'pretty';

  @IsString()
  @IsOptional()
  LOG_LEVEL = 'log';

  @IsString()
  @IsOptional()
  DATABASE_URL?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  DATABASE_POOL_MAX = 10;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  @IsOptional()
  DATABASE_CONNECT_TIMEOUT_SEC = 10;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  @IsOptional()
  DATABASE_POOL_TIMEOUT_SEC = 15;

  @IsString()
  @IsOptional()
  JWT_ACCESS_SECRET?: string;

  @IsString()
  @IsOptional()
  JWT_REFRESH_SECRET?: string;

  @IsString()
  @IsOptional()
  JWT_ACCESS_EXPIRES_IN = '15m';

  @IsString()
  @IsOptional()
  JWT_REFRESH_EXPIRES_IN = '7d';

  @IsBooleanString()
  @IsOptional()
  COOKIE_SECURE = 'false';

  @IsString()
  @IsOptional()
  COOKIE_SAMESITE = 'lax';

  @Type(() => Number)
  @IsInt()
  @Min(1000)
  @IsOptional()
  THROTTLE_TTL_MS = 60000;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  THROTTLE_LIMIT = 100;

  @IsString()
  @IsOptional()
  STORAGE_DRIVER = 'local';

  @IsString()
  @IsOptional()
  LOCAL_UPLOAD_DIR = './uploads';

  @Type(() => Number)
  @IsInt()
  @Min(1024)
  @IsOptional()
  MAX_IMAGE_SIZE_BYTES = 5242880;

  @IsString()
  @IsOptional()
  REDIS_URL?: string;

  @IsString()
  @IsOptional()
  S3_ENDPOINT?: string;

  @IsString()
  @IsOptional()
  S3_REGION?: string;

  @IsString()
  @IsOptional()
  S3_BUCKET?: string;

  @IsString()
  @IsOptional()
  S3_ACCESS_KEY_ID?: string;

  @IsString()
  @IsOptional()
  S3_SECRET_ACCESS_KEY?: string;

  @IsString()
  @IsOptional()
  S3_PUBLIC_BASE_URL?: string;

  @IsString()
  @IsOptional()
  EMAIL_PROVIDER = 'console';

  @IsString()
  @IsOptional()
  EMAIL_FROM = 'BOOKBRIDGE <no-reply@bookbridge.local>';

  @IsString()
  @IsOptional()
  SMTP_HOST?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  @IsOptional()
  SMTP_PORT = 587;

  @IsBooleanString()
  @IsOptional()
  SMTP_SECURE = 'false';

  @IsString()
  @IsOptional()
  SMTP_USER?: string;

  @IsString()
  @IsOptional()
  SMTP_PASS?: string;

  @IsString()
  @IsOptional()
  SMS_PROVIDER = 'disabled';

  @IsString()
  @IsOptional()
  SMS_WEBHOOK_URL?: string;

  @IsString()
  @IsOptional()
  SMS_API_KEY?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  @IsOptional()
  OTP_EXPIRY_MINUTES = 10;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  @IsOptional()
  OTP_MAX_ATTEMPTS = 5;

  @Type(() => Number)
  @IsInt()
  @Min(15)
  @Max(600)
  @IsOptional()
  OTP_RESEND_COOLDOWN_SECONDS = 60;

  @IsString()
  @IsOptional()
  RAZORPAY_KEY_ID?: string;

  @IsString()
  @IsOptional()
  RAZORPAY_KEY_SECRET?: string;

  @IsString()
  @IsOptional()
  RAZORPAY_WEBHOOK_SECRET?: string;

  @IsBooleanString()
  @IsOptional()
  SWAGGER_ENABLED = 'true';
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: false,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const formatted = errors
      .map((error) => Object.values(error.constraints ?? {}).join(', '))
      .filter(Boolean)
      .join('; ');
    throw new Error(`Environment validation failed: ${formatted}`);
  }

  if (
    validatedConfig.NODE_ENV === NodeEnvironment.Production ||
    validatedConfig.NODE_ENV === NodeEnvironment.Staging
  ) {
    const accessSecret = validatedConfig.JWT_ACCESS_SECRET ?? '';
    const refreshSecret = validatedConfig.JWT_REFRESH_SECRET ?? '';
    if (accessSecret.length < 32 || refreshSecret.length < 32) {
      throw new Error(
        'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be at least 32 characters in staging/production',
      );
    }

    const dbUrl = validatedConfig.DATABASE_URL ?? '';
    if (!dbUrl || dbUrl.includes('CHANGE_ME_LOCAL_PASSWORD')) {
      throw new Error(
        'DATABASE_URL must be configured with real credentials in staging/production',
      );
    }

    if (validatedConfig.EMAIL_PROVIDER === 'smtp' && !validatedConfig.SMTP_HOST?.trim()) {
      throw new Error('SMTP_HOST is required when EMAIL_PROVIDER=smtp');
    }
  }

  return validatedConfig;
}
