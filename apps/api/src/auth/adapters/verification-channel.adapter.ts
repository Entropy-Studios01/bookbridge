import { Injectable, Logger } from '@nestjs/common';

export const VERIFICATION_CHANNEL_ADAPTER = 'VERIFICATION_CHANNEL_ADAPTER';

export interface VerificationChannelAdapter {
  sendEmailVerification(params: { email: string; name: string; code: string }): Promise<void>;
  sendPasswordReset(params: { email: string; name: string; code: string }): Promise<void>;
}

@Injectable()
export class ConsoleVerificationAdapter implements VerificationChannelAdapter {
  private readonly logger = new Logger(ConsoleVerificationAdapter.name);

  async sendEmailVerification(params: {
    email: string;
    name: string;
    code: string;
  }): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      this.logger.warn(
        `Email verification adapter is not configured for production; cannot dispatch email to ${params.email}`,
      );
      return;
    }

    this.logger.log(`[DEV Verification] Email verification prepared for ${params.email}`);
  }

  async sendPasswordReset(params: { email: string; name: string; code: string }): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      this.logger.warn(
        `Password reset email adapter is not configured for production; cannot dispatch reset to ${params.email}`,
      );
      return;
    }

    this.logger.log(`[DEV Password Reset] Reset code prepared for ${params.email}`);
  }
}
