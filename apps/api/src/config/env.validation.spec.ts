import { NodeEnvironment, validateEnv } from './env.validation';

describe('validateEnv', () => {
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
});
