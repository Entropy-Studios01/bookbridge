import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

export const PAYMENT_GATEWAY_ADAPTER = 'PAYMENT_GATEWAY_ADAPTER';

export interface PaymentGatewayAdapter {
  isConfigured(): boolean;
  createGatewayOrder(params: {
    amountInr: number;
    currency: string;
    receipt: string;
    notes?: Record<string, string>;
  }): Promise<{ providerOrderId: string }>;
  verifyPaymentSignature(params: {
    providerOrderId: string;
    providerPaymentId: string;
    signature: string;
  }): boolean;
  verifyWebhookSignature(rawBody: string, signature: string): boolean;
  createRefund(params: {
    providerPaymentId: string;
    amountInr: number;
    reason: string;
  }): Promise<{ providerRefundId: string }>;
}

/**
 * Razorpay payment gateway adapter backed by environment credentials.
 * Never fabricates gateway responses or signatures when credentials are absent.
 */
@Injectable()
export class RazorpayGatewayAdapter implements PaymentGatewayAdapter {
  private readonly logger = new Logger(RazorpayGatewayAdapter.name);
  private readonly keyId: string;
  private readonly keySecret: string;
  private readonly webhookSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.keyId = (this.configService.get<string>('RAZORPAY_KEY_ID') ?? '').trim();
    this.keySecret = (this.configService.get<string>('RAZORPAY_KEY_SECRET') ?? '').trim();
    this.webhookSecret = (this.configService.get<string>('RAZORPAY_WEBHOOK_SECRET') ?? '').trim();
  }

  isConfigured(): boolean {
    return this.keyId.length > 0 && this.keySecret.length > 0;
  }

  async createGatewayOrder(params: {
    amountInr: number;
    currency: string;
    receipt: string;
    notes?: Record<string, string>;
  }): Promise<{ providerOrderId: string }> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('Payment gateway credentials are not configured');
    }

    const response = await this.postRazorpay<{ id?: string }>(
      'https://api.razorpay.com/v1/orders',
      {
        amount: Math.round(params.amountInr * 100),
        currency: params.currency,
        receipt: params.receipt,
        notes: params.notes,
      },
    );

    if (!response.id) {
      throw new BadGatewayException('Payment gateway returned an invalid order response');
    }

    return { providerOrderId: response.id };
  }

  verifyPaymentSignature(params: {
    providerOrderId: string;
    providerPaymentId: string;
    signature: string;
  }): boolean {
    if (
      !this.keySecret ||
      !params.providerOrderId ||
      !params.providerPaymentId ||
      !params.signature
    ) {
      return false;
    }

    const expected = createHmac('sha256', this.keySecret)
      .update(`${params.providerOrderId}|${params.providerPaymentId}`)
      .digest('hex');

    return this.timingSafeEqualHex(expected, params.signature);
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    if (!this.webhookSecret || !rawBody || !signature) {
      return false;
    }

    const expected = createHmac('sha256', this.webhookSecret).update(rawBody).digest('hex');
    return this.timingSafeEqualHex(expected, signature);
  }

  async createRefund(params: {
    providerPaymentId: string;
    amountInr: number;
    reason: string;
  }): Promise<{ providerRefundId: string }> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('Payment gateway credentials are not configured');
    }

    const url = `https://api.razorpay.com/v1/payments/${encodeURIComponent(
      params.providerPaymentId,
    )}/refund`;

    const response = await this.postRazorpay<{ id?: string }>(url, {
      amount: Math.round(params.amountInr * 100),
      notes: { reason: params.reason },
    });

    if (!response.id) {
      throw new BadGatewayException('Payment gateway returned an invalid refund response');
    }

    return { providerRefundId: response.id };
  }

  private timingSafeEqualHex(expectedHex: string, providedHex: string): boolean {
    const expectedBuffer = Buffer.from(expectedHex, 'utf8');
    const providedBuffer = Buffer.from(providedHex.trim(), 'utf8');

    if (expectedBuffer.length !== providedBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, providedBuffer);
  }

  private async postRazorpay<T>(url: string, body: Record<string, unknown>): Promise<T> {
    const authHeader = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64');

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${authHeader}`,
        },
        body: JSON.stringify(body),
      });
    } catch (error) {
      this.logger.error(
        'Failed to reach Razorpay API',
        error instanceof Error ? error.message : undefined,
      );
      throw new ServiceUnavailableException('Payment gateway is currently unreachable');
    }

    if (!response.ok) {
      this.logger.warn(`Razorpay API responded with status ${response.status}`);
      throw new BadGatewayException(`Payment gateway rejected request (${response.status})`);
    }

    return (await response.json()) as T;
  }
}
