import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  ListingStatus,
  ListingType,
  NotificationType,
  OrderStatus,
  OrderType,
} from '@prisma/client';
import { EmailService } from '../notifications/email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderRequestDto, UpdateOrderRequestStatusDto } from './dto/orders.dto';

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.REQUESTED]: [OrderStatus.ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]: [
    OrderStatus.CONFIRMED,
    OrderStatus.READY_FOR_PICKUP,
    OrderStatus.SHIPPED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.CONFIRMED]: [
    OrderStatus.READY_FOR_PICKUP,
    OrderStatus.SHIPPED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.READY_FOR_PICKUP]: [OrderStatus.COMPLETED, OrderStatus.DISPUTED],
  [OrderStatus.SHIPPED]: [OrderStatus.COMPLETED, OrderStatus.DISPUTED],
  [OrderStatus.COMPLETED]: [OrderStatus.DISPUTED],
  [OrderStatus.CANCELLED]: [],
  [OrderStatus.DISPUTED]: [],
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    @Optional() private readonly emailService?: EmailService,
  ) {}

  async createRequest(listingId: string, buyerId: string, dto: CreateOrderRequestDto) {
    const listing = await this.prisma.listing.findFirst({
      where: {
        id: listingId,
        deletedAt: null,
        status: ListingStatus.AVAILABLE,
      },
    });

    if (!listing) {
      throw new NotFoundException('Available listing not found');
    }

    if (listing.ownerId === buyerId) {
      throw new BadRequestException('You cannot request your own listing');
    }

    if (listing.listingType === ListingType.EXCHANGE) {
      throw new BadRequestException('Use exchange proposals endpoint for EXCHANGE listings');
    }

    const orderType =
      listing.listingType === ListingType.DONATION ? OrderType.DONATION : OrderType.PURCHASE;

    const fulfilmentMethod = dto.fulfilmentMethod ?? 'PICKUP';
    if (fulfilmentMethod === 'PICKUP' && !listing.pickupAvailable) {
      throw new BadRequestException('Pickup is not enabled for this listing');
    }
    if (fulfilmentMethod === 'SHIPPING' && !listing.shippingAvailable) {
      throw new BadRequestException('Shipping is not enabled for this listing');
    }

    const existingActive = await this.prisma.order.findFirst({
      where: {
        listingId,
        buyerId,
        status: {
          in: [
            OrderStatus.REQUESTED,
            OrderStatus.ACCEPTED,
            OrderStatus.CONFIRMED,
            OrderStatus.READY_FOR_PICKUP,
            OrderStatus.SHIPPED,
          ],
        },
      },
    });

    if (existingActive) {
      throw new BadRequestException('You already have an active request for this listing');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const unitPrice = listing.listingType === ListingType.SALE ? listing.priceInr : null;
      const orderRow = await tx.order.create({
        data: {
          listingId,
          buyerId,
          sellerId: listing.ownerId,
          orderType,
          fulfilmentMethod,
          totalAmountInr: unitPrice,
          note: dto.note?.trim() || null,
          items: {
            create: {
              listingId,
              quantity: 1,
              unitPriceInr: unitPrice,
            },
          },
          ...(orderType === OrderType.PURCHASE
            ? {
                purchaseRequest: {
                  create: {
                    listingId,
                    buyerId,
                    sellerId: listing.ownerId,
                    offeredPriceInr: dto.offeredPriceInr ?? unitPrice,
                    fulfilmentMethod,
                    note: dto.note?.trim() || null,
                  },
                },
              }
            : {
                donationRequest: {
                  create: {
                    listingId,
                    receiverId: buyerId,
                    donorId: listing.ownerId,
                    reason: dto.note?.trim() || null,
                    fulfilmentMethod,
                  },
                },
              }),
          history: {
            create: {
              actorId: buyerId,
              fromStatus: null,
              toStatus: OrderStatus.REQUESTED,
              note: dto.note?.trim() || null,
            },
          },
        },
      });

      await this.notificationsService.createWithClient(tx, {
        userId: listing.ownerId,
        type:
          orderType === OrderType.DONATION
            ? NotificationType.DONATION_REQUEST_CREATED
            : NotificationType.ORDER_REQUEST_CREATED,
        dedupeKey: `order:${orderRow.id}:status:REQUESTED`,
        payload: {
          orderId: orderRow.id,
          listingId: listing.id,
          listingTitle: listing.title,
        },
      });

      return orderRow;
    });

    void this.dispatchOrderEmail(listing.ownerId, listing.title, OrderStatus.REQUESTED);
    return created;
  }

  async listMyRequests(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { buyerId: userId },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            listingType: true,
            priceInr: true,
            city: true,
            state: true,
            status: true,
          },
        },
        seller: {
          select: {
            id: true,
            profile: { select: { name: true, city: true, state: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return orders.map((order) => ({
      ...order,
      requesterId: order.buyerId,
      ownerId: order.sellerId,
      requestType: order.orderType,
      owner: {
        id: order.seller.id,
        name: order.seller.profile?.name ?? 'Reader',
        city: order.seller.profile?.city ?? null,
        state: order.seller.profile?.state ?? null,
      },
    }));
  }

  async listIncomingRequests(sellerId: string) {
    const orders = await this.prisma.order.findMany({
      where: { sellerId },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            listingType: true,
            priceInr: true,
            status: true,
          },
        },
        buyer: {
          select: {
            id: true,
            profile: { select: { name: true, city: true, state: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return orders.map((order) => ({
      ...order,
      requesterId: order.buyerId,
      ownerId: order.sellerId,
      requestType: order.orderType,
      requester: {
        id: order.buyer.id,
        name: order.buyer.profile?.name ?? 'Reader',
        city: order.buyer.profile?.city ?? null,
        state: order.buyer.profile?.state ?? null,
      },
    }));
  }

  async updateStatus(orderId: string, actorId: string, dto: UpdateOrderRequestStatusDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { listing: { select: { id: true, title: true } } },
    });

    if (!order) {
      throw new NotFoundException('Order request not found');
    }

    const isSeller = order.sellerId === actorId;
    const isBuyer = order.buyerId === actorId;
    if (!isSeller && !isBuyer) {
      throw new ForbiddenException('You are not a participant in this order');
    }

    const allowedNext = ALLOWED_TRANSITIONS[order.status];
    if (!allowedNext.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid status transition from ${order.status} to ${dto.status}`,
      );
    }

    if (
      (dto.status === OrderStatus.ACCEPTED ||
        dto.status === OrderStatus.CONFIRMED ||
        dto.status === OrderStatus.READY_FOR_PICKUP ||
        dto.status === OrderStatus.SHIPPED) &&
      !isSeller
    ) {
      throw new ForbiddenException('Only the listing owner can advance the order to this state');
    }

    const recipientId = isSeller ? order.buyerId : order.sellerId;
    const result = await this.prisma.$transaction(async (tx) => {
      let nextStatus = dto.status;
      let buyerConfirmedAt = order.buyerConfirmedAt;
      let sellerConfirmedAt = order.sellerConfirmedAt;

      if (dto.status === OrderStatus.COMPLETED) {
        if (isBuyer) buyerConfirmedAt = new Date();
        if (isSeller) sellerConfirmedAt = new Date();

        if (order.orderType === OrderType.DONATION && (!buyerConfirmedAt || !sellerConfirmedAt)) {
          nextStatus = order.status;
        }
      }

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          status: nextStatus,
          buyerConfirmedAt,
          sellerConfirmedAt,
          history: {
            create: {
              actorId,
              fromStatus: order.status,
              toStatus: nextStatus,
              note: dto.note?.trim() || null,
            },
          },
        },
      });

      if (order.orderType === OrderType.DONATION && dto.status === OrderStatus.COMPLETED) {
        await tx.donationRequest.updateMany({
          where: { orderId },
          data: {
            donorConfirmedAt: sellerConfirmedAt,
            receiverConfirmedAt: buyerConfirmedAt,
          },
        });
      }

      if (nextStatus === OrderStatus.ACCEPTED) {
        await tx.listing.update({
          where: { id: order.listingId },
          data: { status: ListingStatus.RESERVED },
        });
      } else if (nextStatus === OrderStatus.COMPLETED) {
        await tx.listing.update({
          where: { id: order.listingId },
          data: { status: ListingStatus.COMPLETED },
        });
      } else if (nextStatus === OrderStatus.CANCELLED) {
        await tx.listing.update({
          where: { id: order.listingId },
          data: { status: ListingStatus.AVAILABLE },
        });
      }

      await this.notificationsService.createWithClient(tx, {
        userId: recipientId,
        type:
          order.orderType === OrderType.DONATION
            ? NotificationType.DONATION_REQUEST_UPDATED
            : NotificationType.ORDER_REQUEST_UPDATED,
        dedupeKey: `order:${order.id}:status:${nextStatus}`,
        payload: {
          orderId: order.id,
          listingId: order.listingId,
          listingTitle: order.listing.title,
          status: nextStatus,
        },
      });

      return updated;
    });

    void this.dispatchOrderEmail(recipientId, order.listing.title, result.status);
    return result;
  }

  private async dispatchOrderEmail(
    recipientId: string,
    bookTitle: string,
    status: OrderStatus,
  ): Promise<void> {
    if (!this.emailService || typeof this.prisma.user?.findUnique !== 'function') return;
    try {
      const recipient = await this.prisma.user.findUnique({
        where: { id: recipientId },
        select: {
          email: true,
          profile: { select: { name: true } },
          preference: { select: { emailNotifications: true } },
        },
      });
      if (!recipient?.email || recipient.preference?.emailNotifications === false) return;

      await this.emailService.sendTemplateEmail({
        to: recipient.email,
        template: status === OrderStatus.COMPLETED ? 'BOOK_RECEIVED' : 'ORDER_CONFIRMATION',
        vars: {
          name: recipient.profile?.name ?? 'Reader',
          bookTitle,
          status,
        },
      });
    } catch {
      // Email notification failure must never roll back a committed order transaction.
    }
  }
}
