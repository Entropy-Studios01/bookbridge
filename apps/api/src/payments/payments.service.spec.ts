import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  NotificationType,
  OrderStatus,
  OrderType,
  PaymentProvider,
  PaymentStatus,
  RefundStatus,
  UserRole,
} from '@prisma/client';
import { createHmac } from 'crypto';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RazorpayGatewayAdapter } from './adapters/payment-gateway.adapter';
import { PaymentsService } from './payments.service';

function makeConfigService(values: Record<string, string | undefined>): ConfigService {
  return {
    get: jest.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

describe('PaymentsService & RazorpayGatewayAdapter', () => {
  let prisma: {
    order: { findUnique: jest.Mock; update: jest.Mock };
    paymentTransaction: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    paymentRefund: { create: jest.Mock; updateMany: jest.Mock };
    transactionHistory: { create: jest.Mock };
    webhookEvent: { findUnique: jest.Mock; create: jest.Mock; upsert: jest.Mock };
    $transaction: jest.Mock;
  };
  let notifications: { createWithClient: jest.Mock };

  beforeEach(() => {
    prisma = {
      order: { findUnique: jest.fn(), update: jest.fn() },
      paymentTransaction: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      paymentRefund: { create: jest.fn(), updateMany: jest.fn() },
      transactionHistory: { create: jest.fn() },
      webhookEvent: { findUnique: jest.fn(), create: jest.fn(), upsert: jest.fn() },
      $transaction: jest.fn(async (cb: (tx: typeof prisma) => unknown) => cb(prisma)),
    };
    notifications = {
      createWithClient: jest.fn().mockResolvedValue(undefined),
    };
  });

  describe('unconfigured gateway behavior', () => {
    it('throws ServiceUnavailableException (503) and never fakes gateway calls when credentials are absent', async () => {
      const adapter = new RazorpayGatewayAdapter(makeConfigService({}));
      expect(adapter.isConfigured()).toBe(false);
      expect(
        adapter.verifyPaymentSignature({
          providerOrderId: 'order_123',
          providerPaymentId: 'pay_123',
          signature: 'any-sig',
        }),
      ).toBe(false);
      expect(adapter.verifyWebhookSignature('{"id":"evt_1"}', 'any-sig')).toBe(false);

      await expect(
        adapter.createGatewayOrder({
          amountInr: 499,
          currency: 'INR',
          receipt: 'order-1',
        }),
      ).rejects.toThrow(ServiceUnavailableException);

      await expect(
        adapter.createRefund({
          providerPaymentId: 'pay_123',
          amountInr: 499,
          reason: 'Customer cancelled',
        }),
      ).rejects.toThrow(ServiceUnavailableException);

      const service = new PaymentsService(
        prisma as unknown as PrismaService,
        notifications as unknown as NotificationsService,
        adapter,
      );

      prisma.order.findUnique.mockResolvedValue({
        id: 'order-1',
        buyerId: 'buyer-1',
        sellerId: 'seller-1',
        orderType: OrderType.PURCHASE,
        totalAmountInr: 499,
        status: OrderStatus.ACCEPTED,
      });
      prisma.paymentTransaction.findUnique.mockResolvedValue(null);

      await expect(service.initiateOrderPayment('order-1', 'buyer-1', 'idem-503')).rejects.toThrow(
        ServiceUnavailableException,
      );
      expect(prisma.paymentTransaction.create).not.toHaveBeenCalled();
    });
  });

  describe('initiateOrderPayment', () => {
    it('returns existing transaction for matching idempotencyKey without creating a duplicate', async () => {
      const gateway = {
        isConfigured: jest.fn().mockReturnValue(true),
        createGatewayOrder: jest.fn(),
        verifyPaymentSignature: jest.fn(),
        verifyWebhookSignature: jest.fn(),
        createRefund: jest.fn(),
      };
      const service = new PaymentsService(
        prisma as unknown as PrismaService,
        notifications as unknown as NotificationsService,
        gateway,
      );

      const existingTx = {
        id: 'pay-tx-1',
        orderId: 'order-1',
        payerId: 'buyer-1',
        provider: PaymentProvider.RAZORPAY,
        providerOrderId: 'order_rzp_1',
        amountInr: 350,
        currency: 'INR',
        status: PaymentStatus.CREATED,
        idempotencyKey: 'idem-key-1',
      };

      prisma.order.findUnique.mockResolvedValue({
        id: 'order-1',
        buyerId: 'buyer-1',
        sellerId: 'seller-1',
        orderType: OrderType.PURCHASE,
        totalAmountInr: 350,
        status: OrderStatus.REQUESTED,
      });
      prisma.paymentTransaction.findUnique.mockResolvedValue(existingTx);

      const result = await service.initiateOrderPayment('order-1', 'buyer-1', 'idem-key-1');

      expect(result).toEqual(existingTx);
      expect(gateway.createGatewayOrder).not.toHaveBeenCalled();
      expect(prisma.paymentTransaction.create).not.toHaveBeenCalled();
    });

    it('rejects initiation when idempotencyKey belongs to another order or payer', async () => {
      const gateway = {
        isConfigured: jest.fn().mockReturnValue(true),
        createGatewayOrder: jest.fn(),
        verifyPaymentSignature: jest.fn(),
        verifyWebhookSignature: jest.fn(),
        createRefund: jest.fn(),
      };
      const service = new PaymentsService(
        prisma as unknown as PrismaService,
        notifications as unknown as NotificationsService,
        gateway,
      );

      prisma.order.findUnique.mockResolvedValue({
        id: 'order-2',
        buyerId: 'buyer-1',
        sellerId: 'seller-1',
        orderType: OrderType.PURCHASE,
        totalAmountInr: 350,
        status: OrderStatus.REQUESTED,
      });
      prisma.paymentTransaction.findUnique.mockResolvedValue({
        id: 'pay-tx-1',
        orderId: 'order-1',
        payerId: 'buyer-1',
        idempotencyKey: 'idem-shared',
      });

      await expect(
        service.initiateOrderPayment('order-2', 'buyer-1', 'idem-shared'),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects non-buyer initiation with ForbiddenException', async () => {
      const gateway = {
        isConfigured: jest.fn().mockReturnValue(true),
        createGatewayOrder: jest.fn(),
        verifyPaymentSignature: jest.fn(),
        verifyWebhookSignature: jest.fn(),
        createRefund: jest.fn(),
      };
      const service = new PaymentsService(
        prisma as unknown as PrismaService,
        notifications as unknown as NotificationsService,
        gateway,
      );

      prisma.order.findUnique.mockResolvedValue({
        id: 'order-1',
        buyerId: 'buyer-1',
        sellerId: 'seller-1',
        orderType: OrderType.PURCHASE,
        totalAmountInr: 350,
        status: OrderStatus.REQUESTED,
      });

      await expect(service.initiateOrderPayment('order-1', 'other-user')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('verifyPayment', () => {
    const keySecret = 'test_razorpay_secret_value';
    const webhookSecret = 'test_webhook_secret_value';

    it('rejects invalid signature with BadRequestException and leaves order unchanged', async () => {
      const adapter = new RazorpayGatewayAdapter(
        makeConfigService({
          RAZORPAY_KEY_ID: 'rzp_test_key',
          RAZORPAY_KEY_SECRET: keySecret,
          RAZORPAY_WEBHOOK_SECRET: webhookSecret,
        }),
      );
      const service = new PaymentsService(
        prisma as unknown as PrismaService,
        notifications as unknown as NotificationsService,
        adapter,
      );

      prisma.paymentTransaction.findFirst.mockResolvedValue({
        id: 'pay-1',
        orderId: 'order-1',
        payerId: 'buyer-1',
        providerOrderId: 'order_rzp_1',
        status: PaymentStatus.CREATED,
        order: {
          id: 'order-1',
          listingId: 'listing-1',
          sellerId: 'seller-1',
          status: OrderStatus.ACCEPTED,
          listing: { id: 'listing-1', title: 'Clean Code' },
        },
      });

      await expect(
        service.verifyPayment('buyer-1', {
          orderId: 'order-1',
          providerOrderId: 'order_rzp_1',
          providerPaymentId: 'pay_rzp_1',
          signature: 'invalid-signature',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(prisma.order.update).not.toHaveBeenCalled();
    });

    it('verifies valid HMAC-SHA256 signature, captures payment, confirms order, records history, and notifies seller', async () => {
      const adapter = new RazorpayGatewayAdapter(
        makeConfigService({
          RAZORPAY_KEY_ID: 'rzp_test_key',
          RAZORPAY_KEY_SECRET: keySecret,
          RAZORPAY_WEBHOOK_SECRET: webhookSecret,
        }),
      );
      const service = new PaymentsService(
        prisma as unknown as PrismaService,
        notifications as unknown as NotificationsService,
        adapter,
      );

      const providerOrderId = 'order_rzp_999';
      const providerPaymentId = 'pay_rzp_999';
      const validSignature = createHmac('sha256', keySecret)
        .update(`${providerOrderId}|${providerPaymentId}`)
        .digest('hex');

      prisma.paymentTransaction.findFirst.mockResolvedValue({
        id: 'pay-1',
        orderId: 'order-1',
        payerId: 'buyer-1',
        providerOrderId,
        status: PaymentStatus.CREATED,
        order: {
          id: 'order-1',
          listingId: 'listing-1',
          sellerId: 'seller-1',
          status: OrderStatus.ACCEPTED,
          listing: { id: 'listing-1', title: 'CLRS Algorithms' },
        },
      });

      prisma.paymentTransaction.update.mockResolvedValue({
        id: 'pay-1',
        orderId: 'order-1',
        status: PaymentStatus.CAPTURED,
        providerPaymentId,
      });
      prisma.order.update.mockResolvedValue({
        id: 'order-1',
        status: OrderStatus.CONFIRMED,
      });
      prisma.transactionHistory.create.mockResolvedValue({ id: 'hist-1' });

      const result = await service.verifyPayment('buyer-1', {
        orderId: 'order-1',
        providerOrderId,
        providerPaymentId,
        signature: validSignature,
      });

      expect(result.payment.status).toBe(PaymentStatus.CAPTURED);
      expect(result.order.status).toBe(OrderStatus.CONFIRMED);
      expect(prisma.transactionHistory.create).toHaveBeenCalledWith({
        data: {
          orderId: 'order-1',
          actorId: 'buyer-1',
          fromStatus: OrderStatus.ACCEPTED,
          toStatus: OrderStatus.CONFIRMED,
          note: `Payment captured (${providerPaymentId})`,
        },
      });
      expect(notifications.createWithClient).toHaveBeenCalledWith(
        prisma,
        expect.objectContaining({
          userId: 'seller-1',
          type: NotificationType.ORDER_REQUEST_UPDATED,
          payload: expect.objectContaining({
            orderId: 'order-1',
            status: OrderStatus.CONFIRMED,
          }),
        }),
      );
    });
  });

  describe('handleRazorpayWebhook', () => {
    const webhookSecret = 'whsec_test_secret_123';

    it('records invalid webhook event and throws UnauthorizedException', async () => {
      const adapter = new RazorpayGatewayAdapter(
        makeConfigService({
          RAZORPAY_KEY_ID: 'rzp_test_key',
          RAZORPAY_KEY_SECRET: 'rzp_secret',
          RAZORPAY_WEBHOOK_SECRET: webhookSecret,
        }),
      );
      const service = new PaymentsService(
        prisma as unknown as PrismaService,
        notifications as unknown as NotificationsService,
        adapter,
      );

      prisma.webhookEvent.findUnique.mockResolvedValue(null);
      prisma.webhookEvent.create.mockResolvedValue({ id: 'wh-1' });

      await expect(
        service.handleRazorpayWebhook('{"id":"evt_1","event":"payment.captured"}', 'bad-sig', {
          id: 'evt_1',
          event: 'payment.captured',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(prisma.webhookEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            eventId: 'evt_1',
            signatureValid: false,
            processedAt: null,
          }),
        }),
      );
    });

    it('returns duplicate: true for already processed webhook event', async () => {
      const adapter = new RazorpayGatewayAdapter(
        makeConfigService({
          RAZORPAY_KEY_ID: 'rzp_test_key',
          RAZORPAY_KEY_SECRET: 'rzp_secret',
          RAZORPAY_WEBHOOK_SECRET: webhookSecret,
        }),
      );
      const service = new PaymentsService(
        prisma as unknown as PrismaService,
        notifications as unknown as NotificationsService,
        adapter,
      );

      const rawBody = JSON.stringify({ id: 'evt_dup', event: 'payment.captured' });
      const signature = createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

      prisma.webhookEvent.findUnique.mockResolvedValue({
        id: 'wh-1',
        eventId: 'evt_dup',
        processedAt: new Date(),
      });

      const res = await service.handleRazorpayWebhook(rawBody, signature, {
        id: 'evt_dup',
        event: 'payment.captured',
      });

      expect(res).toEqual({ received: true, duplicate: true });
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('refundPayment', () => {
    it('enforces seller/admin authorization and refund balance rules', async () => {
      const gateway = {
        isConfigured: jest.fn().mockReturnValue(true),
        createGatewayOrder: jest.fn(),
        verifyPaymentSignature: jest.fn(),
        verifyWebhookSignature: jest.fn(),
        createRefund: jest.fn().mockResolvedValue({ providerRefundId: 'rfnd_123' }),
      };
      const service = new PaymentsService(
        prisma as unknown as PrismaService,
        notifications as unknown as NotificationsService,
        gateway,
      );

      prisma.paymentTransaction.findUnique.mockResolvedValue({
        id: 'pay-1',
        orderId: 'order-1',
        payerId: 'buyer-1',
        providerPaymentId: 'pay_rzp_1',
        amountInr: 500,
        status: PaymentStatus.CAPTURED,
        order: { id: 'order-1', sellerId: 'seller-1' },
        refunds: [{ id: 'r-prev', amountInr: 200, status: RefundStatus.PROCESSED }],
      });

      await expect(
        service.refundPayment(
          'pay-1',
          { id: 'buyer-1', email: 'b@example.com', roles: [UserRole.BUYER] },
          { reason: 'Unauthorized attempt' },
        ),
      ).rejects.toThrow(ForbiddenException);

      await expect(
        service.refundPayment(
          'pay-1',
          { id: 'seller-1', email: 's@example.com', roles: [UserRole.SELLER] },
          { amountInr: 350, reason: 'Over remaining balance' },
        ),
      ).rejects.toThrow(BadRequestException);

      prisma.paymentRefund.create.mockResolvedValue({
        id: 'r-2',
        paymentId: 'pay-1',
        amountInr: 300,
        status: RefundStatus.PROCESSED,
      });
      prisma.paymentTransaction.update.mockResolvedValue({
        id: 'pay-1',
        status: PaymentStatus.REFUNDED,
      });

      const result = await service.refundPayment(
        'pay-1',
        { id: 'seller-1', email: 's@example.com', roles: [UserRole.SELLER] },
        { amountInr: 300, reason: 'Remaining full refund' },
      );

      expect(result.paymentStatus).toBe(PaymentStatus.REFUNDED);
      expect(gateway.createRefund).toHaveBeenCalledWith({
        providerPaymentId: 'pay_rzp_1',
        amountInr: 300,
        reason: 'Remaining full refund',
      });
    });
  });
});
