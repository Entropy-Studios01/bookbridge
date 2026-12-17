import { redactSensitiveData, redactString } from '../common/logging/log-redactor';
import { buildPooledDatabaseUrl } from '../prisma/prisma.service';
import { NodeEnvironment, validateEnv } from './env.validation';

describe('validateEnv & infrastructure helpers', () => {
  it('applies safe defaults when optional vars are omitted', () => {
    const validated = validateEnv({});

    expect(validated.NODE_ENV).toBe(NodeEnvironment.Development);
    expect(validated.PORT).toBe(4000);
    expect(validated.API_PREFIX).toBe('api/v1');
  });

  it('rejects invalid port numbers', () => {
    expect(() => validateEnv({ PORT: '99999' })).toThrow(/Environment validation failed/);
  });

  it('rejects unsupported NODE_ENV values', () => {
    expect(() => validateEnv({ NODE_ENV: 'invalid_env' })).toThrow(/Environment validation failed/);
  });

  it('requires real secrets and DATABASE_URL in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'short',
        JWT_REFRESH_SECRET: 'short',
      }),
    ).toThrow(/32 characters/);

    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'a-very-strong-production-access-secret-1234',
        JWT_REFRESH_SECRET: 'a-very-strong-production-refresh-secret-5678',
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it('adds pooling and timeout parameters to DATABASE_URL cleanly', () => {
    const pooled = buildPooledDatabaseUrl(
      'postgresql://user:pass@localhost:5432/bookbridge?schema=public',
      { poolMax: 15, connectTimeoutSec: 10, poolTimeoutSec: 20 },
    );
    expect(pooled).toContain('connection_limit=15');
    expect(pooled).toContain('connect_timeout=10');
    expect(pooled).toContain('pool_timeout=20');
  });

  it('redacts tokens, passwords, OTPs, and connection credentials from logs', () => {
    expect(redactString('Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.abc.def')).toBe(
      'Authorization: Bearer [REDACTED]',
    );
    expect(redactSensitiveData({ password: 'secret', otp: '123456', user: 'ok' })).toEqual({
      password: '[REDACTED]',
      otp: '[REDACTED]',
      user: 'ok',
    });
  });
});
