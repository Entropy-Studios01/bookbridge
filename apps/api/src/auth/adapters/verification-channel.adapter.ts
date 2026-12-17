import { Injectable, Logger, Optional } from '@nestjs/common';
import { EmailService } from '../../notifications/email/email.service';

export const VERIFICATION_CHANNEL_ADAPTER = 'VERIFICATION_CHANNEL_ADAPTER';

export interface VerificationChannelAdapter {
  sendWelcome?(params: { email: string; name: string }): Promise<void>;
  sendEmailVerification(params: { email: string; name: string; code: string }): Promise<void>;
  sendPasswordReset(params: { email: string; name: string; code: string }): Promise<void>;
}

@Injectable()
export class ConsoleVerificationAdapter implements VerificationChannelAdapter {
  private readonly logger = new Logger(ConsoleVerificationAdapter.name);

  constructor(@Optional() private readonly emailService?: EmailService) {}

  async sendWelcome(params: { email: string; name: string }): Promise<void> {
    if (this.emailService) {
      await this.emailService.sendTemplateEmail({
        to: params.email,
        template: 'WELCOME',
        vars: { name: params.name },
      });
      return;
    }

    if (process.env.NODE_ENV !== 'production') {
      this.logger.log(`[DEV Welcome] Welcome email prepared for ${params.email}`);
    }
  }

  async sendEmailVerification(params: {
    email: string;
    name: string;
    code: string;
  }): Promise<void> {
    if (this.emailService) {
      await this.emailService.sendTemplateEmail({
        to: params.email,
        template: 'EMAIL_VERIFICATION',
        vars: { name: params.name, code: params.code },
      });
      return;
    }

    if (process.env.NODE_ENV === 'production') {
      this.logger.warn(
        `Email verification adapter is not configured for production; cannot dispatch email to ${params.email}`,
      );
      return;
    }

    this.logger.log(`[DEV Verification] Email verification prepared for ${params.email}`);
  }

  async sendPasswordReset(params: { email: string; name: string; code: string }): Promise<void> {
    if (this.emailService) {
      await this.emailService.sendTemplateEmail({
        to: params.email,
        template: 'PASSWORD_RESET',
        vars: { name: params.name, code: params.code },
      });
      return;
    }

    if (process.env.NODE_ENV === 'production') {
      this.logger.warn(
        `Password reset email adapter is not configured for production; cannot dispatch reset to ${params.email}`,
      );
      return;
    }

    this.logger.log(`[DEV Password Reset] Reset code prepared for ${params.email}`);
  }
}
