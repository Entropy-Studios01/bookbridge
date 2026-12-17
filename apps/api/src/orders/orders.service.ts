import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ListingStatus,
  ListingType,
  NotificationType,
  OrderRequestStatus,
  RequestType,
} from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderRequestDto, UpdateOrderRequestStatusDto } from './dto/orders.dto';

const ALLOWED_TRANSITIONS: Record<OrderRequestStatus, OrderRequestStatus[]> = {
  [OrderRequestStatus.REQUESTED]: [OrderRequestStatus.ACCEPTED, OrderRequestStatus.CANCELLED],
  [OrderRequestStatus.ACCEPTED]: [
    OrderRequestStatus.CONFIRMED,
    OrderRequestStatus.READY_FOR_PICKUP_OR_SHIPPED,
    OrderRequestStatus.CANCELLED,
  ],
  [OrderRequestStatus.PAYMENT_PENDING]: [
    OrderRequestStatus.CONFIRMED,
    OrderRequestStatus.CANCELLED,
  ],
  [OrderRequestStatus.CONFIRMED]: [
    OrderRequestStatus.READY_FOR_PICKUP_OR_SHIPPED,
    OrderRequestStatus.CANCELLED,
  ],
  [OrderRequestStatus.READY_FOR_PICKUP_OR_SHIPPED]: [
    OrderRequestStatus.COMPLETED,
    OrderRequestStatus.DISPUTED,
  ],
  [OrderRequestStatus.COMPLETED]: [OrderRequestStatus.DISPUTED],
  [OrderRequestStatus.CANCELLED]: [],
  [OrderRequestStatus.DISPUTED]: [],
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createRequest(listingId: string, requesterId: string, dto: CreateOrderRequestDto) {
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

    if (listing.ownerId === requesterId) {
      throw new BadRequestException('You cannot request your own listing');
    }

    if (listing.listingType === ListingType.EXCHANGE) {
      throw new BadRequestException('Use exchange proposals endpoint for EXCHANGE listings');
    }

    const requestType =
      listing.listingType === ListingType.DONATION ? RequestType.DONATION : RequestType.PURCHASE;

    const fulfilmentMethod = dto.fulfilmentMethod ?? 'PICKUP';
    if (fulfilmentMethod === 'PICKUP' && !listing.pickupAvailable) {
      throw new BadRequestException('Pickup is not enabled for this listing');
    }
    if (fulfilmentMethod === 'SHIPPING' && !listing.shippingAvailable) {
      throw new BadRequestException('Shipping is not enabled for this listing');
    }

    const existingActive = await this.prisma.orderRequest.findFirst({
      where: {
        listingId,
        requesterId,
        status: {
          in: [
            OrderRequestStatus.REQUESTED,
            OrderRequestStatus.ACCEPTED,
            OrderRequestStatus.CONFIRMED,
            OrderRequestStatus.READY_FOR_PICKUP_OR_SHIPPED,
          ],
        },
      },
    });

    if (existingActive) {
      throw new BadRequestException('You already have an active request for this listing');
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.orderRequest.create({
        data: {
          listingId,
          requesterId,
          ownerId: listing.ownerId,
          requestType,
          fulfilmentMethod,
          note: dto.note?.trim() || null,
        },
      });

      await this.notificationsService.createWithClient(tx, {
        userId: listing.ownerId,
        type:
          requestType === RequestType.DONATION
            ? NotificationType.DONATION_REQUEST_CREATED
            : NotificationType.ORDER_REQUEST_CREATED,
        payload: {
          requestId: created.id,
          listingId: listing.id,
          listingTitle: listing.title,
        },
      });

      return created;
    });
  }

  async listMyRequests(userId: string) {
    return this.prisma.orderRequest.findMany({
      where: { requesterId: userId },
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
        owner: {
          select: { id: true, name: true, city: true, state: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listIncomingRequests(ownerId: string) {
    return this.prisma.orderRequest.findMany({
      where: { ownerId },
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
        requester: {
          select: { id: true, name: true, city: true, state: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(requestId: string, actorId: string, dto: UpdateOrderRequestStatusDto) {
    const order = await this.prisma.orderRequest.findUnique({
      where: { id: requestId },
      include: { listing: { select: { id: true, title: true } } },
    });

    if (!order) {
      throw new NotFoundException('Request not found');
    }

    const isOwner = order.ownerId === actorId;
    const isRequester = order.requesterId === actorId;
    if (!isOwner && !isRequester) {
      throw new ForbiddenException('You are not a participant in this request');
    }

    const allowedNext = ALLOWED_TRANSITIONS[order.status];
    if (!allowedNext.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid status transition from ${order.status} to ${dto.status}`,
      );
    }

    if (
      (dto.status === OrderRequestStatus.ACCEPTED ||
        dto.status === OrderRequestStatus.CONFIRMED ||
        dto.status === OrderRequestStatus.READY_FOR_PICKUP_OR_SHIPPED) &&
      !isOwner
    ) {
      throw new ForbiddenException('Only the listing owner can advance the order to this state');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.orderRequest.update({
        where: { id: requestId },
        data: {
          status: dto.status,
          ...(dto.status === OrderRequestStatus.COMPLETED && isOwner
            ? { ownerConfirmedAt: new Date() }
            : {}),
          ...(dto.status === OrderRequestStatus.COMPLETED && isRequester
            ? { requesterConfirmedAt: new Date() }
            : {}),
        },
      });

      if (dto.status === OrderRequestStatus.ACCEPTED) {
        await tx.listing.update({
          where: { id: order.listingId },
          data: { status: ListingStatus.RESERVED },
        });
      } else if (dto.status === OrderRequestStatus.COMPLETED) {
        await tx.listing.update({
          where: { id: order.listingId },
          data: { status: ListingStatus.COMPLETED },
        });
      } else if (dto.status === OrderRequestStatus.CANCELLED) {
        await tx.listing.update({
          where: { id: order.listingId },
          data: { status: ListingStatus.AVAILABLE },
        });
      }

      const recipientId = isOwner ? order.requesterId : order.ownerId;
      await this.notificationsService.createWithClient(tx, {
        userId: recipientId,
        type:
          order.requestType === RequestType.DONATION
            ? NotificationType.DONATION_REQUEST_UPDATED
            : NotificationType.ORDER_REQUEST_UPDATED,
        payload: {
          requestId: order.id,
          listingId: order.listingId,
          listingTitle: order.listing.title,
          status: dto.status,
        },
      });

      return updated;
    });
  }
}
