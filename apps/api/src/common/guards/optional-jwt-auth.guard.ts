import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Attaches `req.user` when a valid Bearer access token is provided while still
 * allowing unauthenticated requests to proceed with `req.user = undefined`.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  override canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<{ headers?: { authorization?: string } }>();
    if (!req?.headers?.authorization) {
      return true;
    }
    return super.canActivate(context);
  }

  override handleRequest<TUser = unknown>(_err: unknown, user: TUser): TUser | undefined {
    return user || undefined;
  }
}
