import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { redactString } from '../../common/logging/log-redactor';

export const SMS_PROVIDER_ADAPTER = 'SMS_PROVIDER_ADAPTER';

export interface SmsDispatchResult {
  delivered: boolean;
  provider: string;
}

export interface SmsProviderAdapter {
  isConfigured(): boolean;
  sendOtp(params: { phone: string; message: string }): Promise<SmsDispatchResult>;
}

/**
 * Extensible SMS provider supporting disabled fail-closed mode and HTTPS webhook gateways.
 * Never logs OTP values and never mocks SMS success in production.
 */
@Injectable()
export class ConfigurableSmsProviderAdapter implements SmsProviderAdapter {
  private readonly logger = new Logger(ConfigurableSmsProviderAdapter.name);
  private readonly provider: string;
  private readonly webhookUrl: string;
  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.provider = (this.configService.get<string>('SMS_PROVIDER', 'disabled') || 'disabled')
      .trim()
      .toLowerCase();
    this.webhookUrl = (this.configService.get<string>('SMS_WEBHOOK_URL') ?? '').trim();
    this.apiKey = (this.configService.get<string>('SMS_API_KEY') ?? '').trim();
  }

  isConfigured(): boolean {
    if (this.provider === 'webhook') {
      return this.webhookUrl.startsWith('https://') && this.apiKey.length > 0;
    }
    return false;
  }

  async sendOtp(params: { phone: string; message: string }): Promise<SmsDispatchResult> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('SMS OTP provider is not configured on this server');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          to: params.phone,
          message: params.message,
        }),
      });

      if (!response.ok) {
        this.logger.warn(`SMS webhook gateway rejected OTP request (${response.status})`);
        throw new ServiceUnavailableException('SMS provider failed to deliver OTP');
      }

      this.logger.log(`SMS OTP dispatched via webhook to ${this.maskPhone(params.phone)}`);
      return { delivered: true, provider: 'webhook' };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      this.logger.error(
        `SMS OTP dispatch error: ${error instanceof Error ? redactString(error.message) : 'network error'}`,
      );
      throw new ServiceUnavailableException('SMS provider is currently unreachable');
    } finally {
      clearTimeout(timeout);
    }
  }

  private maskPhone(phone: string): string {
    const trimmed = phone.trim();
    if (trimmed.length <= 4) return '****';
    return `${'*'.repeat(trimmed.length - 4)}${trimmed.slice(-4)}`;
  }
}
