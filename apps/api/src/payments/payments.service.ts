import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  NotificationType,
  OrderStatus,
  OrderType,
  PaymentProvider,
  PaymentStatus,
  Prisma,
  RefundStatus,
  UserRole,
} from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { PAYMENT_GATEWAY_ADAPTER, PaymentGatewayAdapter } from './adapters/payment-gateway.adapter';
import { RefundPaymentDto, VerifyPaymentDto } from './dto/payments.dto';

interface RazorpayWebhookPayload {
  id?: string;
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
      };
    };
  };
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    @Inject(PAYMENT_GATEWAY_ADAPTER)
    private readonly gateway: PaymentGatewayAdapter,
  ) {}

  async initiateOrderPayment(orderId: string, buyerId: string, idempotencyKey?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.buyerId !== buyerId) {
      throw new ForbiddenException('Only the buyer can initiate payment for this order');
    }

    if (order.orderType !== OrderType.PURCHASE) {
      throw new BadRequestException('Payment is only supported for purchase orders');
    }

    if (order.totalAmountInr === null || order.totalAmountInr <= 0) {
      throw new BadRequestException('Order total amount must be greater than zero');
    }

    if (order.status !== OrderStatus.REQUESTED && order.status !== OrderStatus.ACCEPTED) {
      throw new BadRequestException('Order is not in a payable state');
    }

    const normalizedKey = idempotencyKey?.trim();
    if (normalizedKey) {
      const existing = await this.prisma.paymentTransaction.findUnique({
        where: { idempotencyKey: normalizedKey },
      });

      if (existing) {
        if (existing.orderId !== orderId || existing.payerId !== buyerId) {
          throw new ConflictException(
            'Idempotency key has already been used for a different transaction',
          );
        }

        return existing;
      }
    }

    const gatewayOrder = await this.gateway.createGatewayOrder({
      amountInr: order.totalAmountInr,
      currency: 'INR',
      receipt: order.id,
      notes: {
        orderId: order.id,
        buyerId,
        sellerId: order.sellerId,
      },
    });

    return this.prisma.paymentTransaction.create({
      data: {
        orderId: order.id,
        payerId: buyerId,
        provider: PaymentProvider.RAZORPAY,
        providerOrderId: gatewayOrder.providerOrderId,
        amountInr: order.totalAmountInr,
        currency: 'INR',
        status: PaymentStatus.CREATED,
        idempotencyKey: normalizedKey || randomUUID(),
        metadata: {
          receipt: order.id,
        },
      },
    });
  }

  async verifyPayment(buyerId: string, dto: VerifyPaymentDto) {
    const payment = await this.prisma.paymentTransaction.findFirst({
      where: {
        orderId: dto.orderId,
        providerOrderId: dto.providerOrderId,
      },
      include: {
        order: {
          include: {
            listing: { select: { id: true, title: true } },
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment transaction not found');
    }

    if (payment.payerId !== buyerId) {
      throw new ForbiddenException('You are not authorized to verify this payment');
    }

    const signatureValid = this.gateway.verifyPaymentSignature({
      providerOrderId: dto.providerOrderId,
      providerPaymentId: dto.providerPaymentId,
      signature: dto.signature,
    });

    if (!signatureValid) {
      throw new BadRequestException('Invalid payment signature');
    }

    if (payment.status === PaymentStatus.CAPTURED) {
      if (payment.providerPaymentId === dto.providerPaymentId) {
        return {
          payment,
          order: payment.order,
        };
      }

      throw new ConflictException('Payment has already been captured with a different payment ID');
    }

    if (payment.status === PaymentStatus.REFUNDED || payment.status === PaymentStatus.FAILED) {
      throw new BadRequestException('Payment cannot be verified in its current state');
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.paymentTransaction.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.CAPTURED,
          providerPaymentId: dto.providerPaymentId,
        },
      });

      const updatedOrder = await tx.order.update({
        where: { id: payment.orderId },
        data: { status: OrderStatus.CONFIRMED },
      });

      await tx.transactionHistory.create({
        data: {
          orderId: payment.orderId,
          actorId: buyerId,
          fromStatus: payment.order.status,
          toStatus: OrderStatus.CONFIRMED,
          note: `Payment captured (${dto.providerPaymentId})`,
        },
      });

      await this.notificationsService.createWithClient(tx, {
        userId: payment.order.sellerId,
        type: NotificationType.ORDER_REQUEST_UPDATED,
        payload: {
          orderId: payment.orderId,
          listingId: payment.order.listingId,
          ...(payment.order.listing ? { listingTitle: payment.order.listing.title } : {}),
          status: OrderStatus.CONFIRMED,
          paymentId: payment.id,
        },
      });

      return {
        payment: updatedPayment,
        order: updatedOrder,
      };
    });
  }

  async handleRazorpayWebhook(
    rawBody: string,
    signature: string,
    payload: Record<string, unknown>,
  ): Promise<{ received: boolean; duplicate: boolean }> {
    const typedPayload = payload as RazorpayWebhookPayload;
    const rawId = typeof typedPayload?.id === 'string' ? typedPayload.id.trim() : '';
    const eventId = rawId.length > 0 ? rawId : createHash('sha256').update(rawBody).digest('hex');
    const eventType =
      typeof typedPayload?.event === 'string' && typedPayload.event.trim().length > 0
        ? typedPayload.event.trim()
        : 'unknown';

    const signatureValid = this.gateway.verifyWebhookSignature(rawBody, signature);
    const existing = await this.prisma.webhookEvent.findUnique({
      where: { eventId },
    });

    if (!signatureValid) {
      if (!existing) {
        await this.prisma.webhookEvent.create({
          data: {
            provider: 'RAZORPAY',
            eventId,
            eventType,
            payload: payload as Prisma.InputJsonValue,
            signatureValid: false,
            processedAt: null,
          },
        });
      }

      throw new UnauthorizedException('Invalid webhook signature');
    }

    if (existing && existing.processedAt !== null) {
      return { received: true, duplicate: true };
    }

    const processedAt = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.webhookEvent.upsert({
        where: { eventId },
        create: {
          provider: 'RAZORPAY',
          eventId,
          eventType,
          payload: payload as Prisma.InputJsonValue,
          signatureValid: true,
          processedAt,
        },
        update: {
          eventType,
          payload: payload as Prisma.InputJsonValue,
          signatureValid: true,
          processedAt,
        },
      });

      await this.applyWebhookDomainEvent(tx, eventType, typedPayload);
    });

    return { received: true, duplicate: false };
  }

  async refundPayment(paymentId: string, actor: AuthenticatedUser, dto: RefundPaymentDto) {
    const payment = await this.prisma.paymentTransaction.findUnique({
      where: { id: paymentId },
      include: {
        order: true,
        refunds: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment transaction not found');
    }

    const isAdmin =
      actor.roles.includes(UserRole.ADMIN) || actor.roles.includes(UserRole.SUPER_ADMIN);
    const isSeller = payment.order.sellerId === actor.id;

    if (!isAdmin && !isSeller) {
      throw new ForbiddenException('Only an admin or the order seller can refund this payment');
    }

    if (payment.status !== PaymentStatus.CAPTURED) {
      throw new BadRequestException('Only captured payments can be refunded');
    }

    if (!payment.providerPaymentId) {
      throw new BadRequestException('Payment is missing provider payment identifier');
    }

    const previousRefundedInr = payment.refunds
      .filter((refund) => refund.status === RefundStatus.PROCESSED)
      .reduce((sum, refund) => sum + refund.amountInr, 0);

    const remainingRefundableInr = payment.amountInr - previousRefundedInr;
    const refundAmountInr = dto.amountInr ?? remainingRefundableInr;

    if (
      remainingRefundableInr <= 0 ||
      refundAmountInr <= 0 ||
      refundAmountInr > remainingRefundableInr
    ) {
      throw new BadRequestException('Refund amount exceeds remaining refundable balance');
    }

    const gatewayRefund = await this.gateway.createRefund({
      providerPaymentId: payment.providerPaymentId,
      amountInr: refundAmountInr,
      reason: dto.reason.trim(),
    });

    const isFullRefund = previousRefundedInr + refundAmountInr >= payment.amountInr;

    return this.prisma.$transaction(async (tx) => {
      const refund = await tx.paymentRefund.create({
        data: {
          paymentId: payment.id,
          amountInr: refundAmountInr,
          reason: dto.reason.trim(),
          providerRefundId: gatewayRefund.providerRefundId,
          status: RefundStatus.PROCESSED,
        },
      });

      const updatedPayment = isFullRefund
        ? await tx.paymentTransaction.update({
            where: { id: payment.id },
            data: { status: PaymentStatus.REFUNDED },
          })
        : payment;

      return {
        refund,
        paymentStatus: updatedPayment.status,
      };
    });
  }

  async listMyPayments(userId: string) {
    return this.prisma.paymentTransaction.findMany({
      where: { payerId: userId },
      include: {
        refunds: {
          orderBy: { createdAt: 'desc' },
        },
        order: {
          select: {
            id: true,
            status: true,
            totalAmountInr: true,
            listingId: true,
            listing: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async applyWebhookDomainEvent(
    tx: Prisma.TransactionClient,
    eventType: string,
    payload: RazorpayWebhookPayload,
  ): Promise<void> {
    if (eventType === 'payment.captured') {
      const paymentEntity = payload.payload?.payment?.entity;
      if (!paymentEntity?.order_id || !paymentEntity?.id) {
        return;
      }

      const payment = await tx.paymentTransaction.findUnique({
        where: { providerOrderId: paymentEntity.order_id },
        include: {
          order: {
            include: {
              listing: { select: { id: true, title: true } },
            },
          },
        },
      });

      if (
        !payment ||
        payment.status === PaymentStatus.CAPTURED ||
        payment.status === PaymentStatus.REFUNDED
      ) {
        return;
      }

      await tx.paymentTransaction.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.CAPTURED,
          providerPaymentId: paymentEntity.id,
        },
      });

      if (
        payment.order.status === OrderStatus.REQUESTED ||
        payment.order.status === OrderStatus.ACCEPTED
      ) {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: OrderStatus.CONFIRMED },
        });

        await tx.transactionHistory.create({
          data: {
            orderId: payment.orderId,
            actorId: payment.payerId,
            fromStatus: payment.order.status,
            toStatus: OrderStatus.CONFIRMED,
            note: `Payment captured via webhook (${paymentEntity.id})`,
          },
        });

        await this.notificationsService.createWithClient(tx, {
          userId: payment.order.sellerId,
          type: NotificationType.ORDER_REQUEST_UPDATED,
          payload: {
            orderId: payment.orderId,
            listingId: payment.order.listingId,
            ...(payment.order.listing ? { listingTitle: payment.order.listing.title } : {}),
            status: OrderStatus.CONFIRMED,
            paymentId: payment.id,
          },
        });
      }

      return;
    }

    if (eventType === 'payment.failed') {
      const orderId = payload.payload?.payment?.entity?.order_id;
      if (!orderId) {
        return;
      }

      const payment = await tx.paymentTransaction.findUnique({
        where: { providerOrderId: orderId },
      });

      if (
        payment &&
        (payment.status === PaymentStatus.CREATED || payment.status === PaymentStatus.AUTHORIZED)
      ) {
        await tx.paymentTransaction.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
      }

      return;
    }

    if (eventType === 'refund.processed') {
      const refundId = payload.payload?.refund?.entity?.id;
      if (!refundId) {
        return;
      }

      await tx.paymentRefund.updateMany({
        where: { providerRefundId: refundId },
        data: { status: RefundStatus.PROCESSED },
      });
    }
  }
}
