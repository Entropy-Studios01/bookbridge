import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { redactString } from '../../common/logging/log-redactor';
import { JobsService } from '../../jobs/jobs.service';
import { EmailTemplateName, renderEmailTemplate } from './email-templates';

export interface EmailSendResult {
  delivered: boolean;
  provider: 'smtp' | 'console' | 'disabled';
  attempts: number;
  error?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly provider: string;
  private readonly fromAddress: string;
  private readonly appUrl: string;
  private readonly transporter: Transporter | null;

  constructor(
    private readonly configService: ConfigService,
    private readonly jobsService: JobsService,
  ) {
    this.provider = (this.configService.get<string>('EMAIL_PROVIDER', 'console') || 'console')
      .trim()
      .toLowerCase();
    this.fromAddress = this.configService.get<string>(
      'EMAIL_FROM',
      'BOOKBRIDGE <no-reply@bookbridge.local>',
    );
    this.appUrl = this.configService.get<string>('APP_URL', 'http://localhost:3000');

    const smtpHost = (this.configService.get<string>('SMTP_HOST') ?? '').trim();
    if (this.provider === 'smtp' && smtpHost) {
      const port = Number(this.configService.get<number>('SMTP_PORT', 587)) || 587;
      const secure = this.configService.get<string>('SMTP_SECURE', 'false') === 'true';
      const user = (this.configService.get<string>('SMTP_USER') ?? '').trim();
      const pass = (this.configService.get<string>('SMTP_PASS') ?? '').trim();

      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure,
        ...(user && pass ? { auth: { user, pass } } : {}),
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });
    } else {
      this.transporter = null;
    }
  }

  isSmtpConfigured(): boolean {
    return this.transporter !== null;
  }

  async sendTemplateEmail(params: {
    to: string;
    template: EmailTemplateName;
    vars: Record<string, string | number | undefined>;
    maxRetries?: number;
  }): Promise<EmailSendResult> {
    const recipient = params.to.trim().toLowerCase();
    const rendered = renderEmailTemplate(params.template, params.vars, this.appUrl);

    if (this.provider === 'smtp') {
      if (!this.transporter) {
        this.logger.warn(
          `SMTP email provider selected without SMTP_HOST; skipping ${params.template} email`,
        );
        return { delivered: false, provider: 'disabled', attempts: 0 };
      }

      const maxAttempts = Math.min(Math.max(params.maxRetries ?? 3, 1), 5);
      let lastError = 'Unknown SMTP error';

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          await this.transporter.sendMail({
            from: this.fromAddress,
            to: recipient,
            subject: rendered.subject,
            text: rendered.text,
            html: rendered.html,
          });
          this.logger.log(
            `Email dispatched (${params.template}) to ${this.maskEmail(recipient)} on attempt ${attempt}`,
          );
          await this.jobsService
            .enqueue({
              type: 'notification.dispatch',
              data: { channel: 'email', template: params.template, status: 'delivered' },
            })
            .catch(() => undefined);
          return { delivered: true, provider: 'smtp', attempts: attempt };
        } catch (error) {
          lastError =
            error instanceof Error ? redactString(error.message) : 'SMTP transport failed';
          this.logger.warn(
            `Email delivery attempt ${attempt}/${maxAttempts} failed for ${params.template} (${this.maskEmail(recipient)}): ${lastError}`,
          );
          if (attempt < maxAttempts) {
            await new Promise((resolve) => setTimeout(resolve, attempt * 150));
          }
        }
      }

      this.logger.error(
        `Email delivery permanently failed for ${params.template} (${this.maskEmail(recipient)}) after ${maxAttempts} attempts`,
      );
      return { delivered: false, provider: 'smtp', attempts: maxAttempts, error: lastError };
    }

    if (process.env.NODE_ENV === 'production') {
      this.logger.warn(
        `Production email delivery is disabled (EMAIL_PROVIDER=${this.provider}); ${params.template} email not dispatched`,
      );
      return { delivered: false, provider: 'disabled', attempts: 0 };
    }

    // Never log OTPs, reset codes, or email bodies in console logs.
    this.logger.log(
      `[DEV Email:${params.template}] Prepared "${rendered.subject}" for ${this.maskEmail(recipient)}`,
    );
    return { delivered: false, provider: 'console', attempts: 1 };
  }

  private maskEmail(email: string): string {
    const [local, domain] = email.split('@');
    if (!local || !domain) return '***';
    const prefix = local.slice(0, 2);
    return `${prefix}***@${domain}`;
  }
}
