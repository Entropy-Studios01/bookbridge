import { registerDecorator, ValidationArguments, ValidationOptions } from 'class-validator';

const PRIVATE_OR_LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);

export function isSafePublicHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      PRIVATE_OR_LOOPBACK_HOSTS.has(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }

    // Block RFC1918, loopback, and link-local IPv4 ranges (SSRF protection)
    if (
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function IsSafePublicHttpUrl(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isSafePublicHttpUrl',
      target: object.constructor,
      propertyName,
      options: {
        message: `${propertyName} must be a valid public http(s) URL`,
        ...validationOptions,
      },
      validator: {
        validate(value: unknown, _args: ValidationArguments): boolean {
          if (value === undefined || value === null || value === '') return true;
          return typeof value === 'string' && isSafePublicHttpUrl(value);
        },
      },
    });
  };
}
