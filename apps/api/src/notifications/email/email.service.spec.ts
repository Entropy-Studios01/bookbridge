import { ConfigService } from '@nestjs/config';
import { JobsService } from '../../jobs/jobs.service';
import { renderEmailTemplate } from './email-templates';
import { EmailService } from './email.service';

describe('EmailService & Email Templates', () => {
  it('escapes HTML entities in rendered templates to prevent XSS in emails', () => {
    const rendered = renderEmailTemplate('ORDER_CONFIRMATION', {
      name: '<script>alert(1)</script>',
      bookTitle: 'Physics & "Mechanics"',
      status: 'ACCEPTED',
    });

    expect(rendered.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(rendered.html).toContain('Physics &amp; &quot;Mechanics&quot;');
    expect(rendered.subject).toContain('Physics & "Mechanics"');
  });

  it('handles console mode safely and fails closed when SMTP_HOST is missing', async () => {
    const jobsService = { enqueue: jest.fn().mockResolvedValue({ queued: true, mode: 'inline' }) };

    const consoleConfig = {
      get: jest.fn((key: string, fallback?: unknown) => {
        if (key === 'EMAIL_PROVIDER') return 'console';
        return fallback;
      }),
    } as unknown as ConfigService;

    const consoleService = new EmailService(consoleConfig, jobsService as unknown as JobsService);
    expect(consoleService.isSmtpConfigured()).toBe(false);
    const consoleRes = await consoleService.sendTemplateEmail({
      to: 'reader@example.com',
      template: 'WELCOME',
      vars: { name: 'Aarav' },
    });
    expect(consoleRes.provider).toBe('console');
    expect(consoleRes.delivered).toBe(false);

    const smtpMissingConfig = {
      get: jest.fn((key: string, fallback?: unknown) => {
        if (key === 'EMAIL_PROVIDER') return 'smtp';
        if (key === 'SMTP_HOST') return '';
        return fallback;
      }),
    } as unknown as ConfigService;

    const smtpDisabled = new EmailService(smtpMissingConfig, jobsService as unknown as JobsService);
    const disabledRes = await smtpDisabled.sendTemplateEmail({
      to: 'reader@example.com',
      template: 'WELCOME',
      vars: { name: 'Aarav' },
    });
    expect(disabledRes.provider).toBe('disabled');
    expect(disabledRes.delivered).toBe(false);
  });

  it('retries transient SMTP failures and succeeds when transport recovers', async () => {
    const jobsService = { enqueue: jest.fn().mockResolvedValue({ queued: true, mode: 'inline' }) };
    const smtpConfig = {
      get: jest.fn((key: string, fallback?: unknown) => {
        if (key === 'EMAIL_PROVIDER') return 'smtp';
        if (key === 'SMTP_HOST') return 'smtp.example.com';
        if (key === 'SMTP_PORT') return 587;
        return fallback;
      }),
    } as unknown as ConfigService;

    const service = new EmailService(smtpConfig, jobsService as unknown as JobsService);
    const sendMailMock = jest
      .fn()
      .mockRejectedValueOnce(new Error('Temporary SMTP timeout'))
      .mockResolvedValueOnce({ messageId: 'msg-1' });
    (service as unknown as { transporter: { sendMail: jest.Mock } }).transporter = {
      sendMail: sendMailMock,
    };

    const result = await service.sendTemplateEmail({
      to: 'reader@example.com',
      template: 'EMAIL_VERIFICATION',
      vars: { name: 'Aarav', code: '123456' },
      maxRetries: 2,
    });

    expect(result).toEqual({ delivered: true, provider: 'smtp', attempts: 2 });
    expect(sendMailMock).toHaveBeenCalledTimes(2);
    expect(jobsService.enqueue).toHaveBeenCalledTimes(1);
  });
});
