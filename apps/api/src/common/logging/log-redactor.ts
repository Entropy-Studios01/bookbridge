const SENSITIVE_KEY_PATTERN =
  /password|token|secret|authorization|cookie|otp|code|signature|apikey|api_key|pass|credential|cvv|card/i;

export function redactString(value: string): string {
  return value
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/postgresql:\/\/[^@\s]+@/gi, 'postgresql://[REDACTED]@')
    .replace(/redis:\/\/[^@\s]+@/gi, 'redis://[REDACTED]@');
}

export function redactSensitiveData(input: unknown, depth = 0): unknown {
  if (depth > 5) return '[TRUNCATED]';
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') return redactString(input);
  if (typeof input !== 'object') return input;

  if (Array.isArray(input)) {
    return input.map((item) => redactSensitiveData(item, depth + 1));
  }

  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = redactSensitiveData(val, depth + 1);
    }
  }
  return out;
}
