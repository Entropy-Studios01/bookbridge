import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ListingStatus, ListingType, OrderStatus, OrderType } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: {
    listing: { findFirst: jest.Mock; update: jest.Mock };
    order: { findFirst: jest.Mock; findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
    donationRequest: { updateMany: jest.Mock };
    $transaction: jest.Mock;
  };
  let notifications: { createWithClient: jest.Mock };

  beforeEach(() => {
    prisma = {
      listing: { findFirst: jest.fn(), update: jest.fn() },
      order: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      donationRequest: { updateMany: jest.fn() },
      $transaction: jest.fn(async (cb: (tx: typeof prisma) => unknown) => cb(prisma)),
    };
    notifications = { createWithClient: jest.fn().mockResolvedValue(undefined) };
    service = new OrdersService(
      prisma as unknown as PrismaService,
      notifications as unknown as NotificationsService,
    );
  });

  it('prevents requesting own listing', async () => {
    prisma.listing.findFirst.mockResolvedValue({
      id: 'l-1',
      ownerId: 'u-1',
      listingType: ListingType.SALE,
      status: ListingStatus.AVAILABLE,
      pickupAvailable: true,
    });

    await expect(service.createRequest('l-1', 'u-1', {})).rejects.toThrow(BadRequestException);
  });

  it('prevents buyer from accepting their own order', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'o-1',
      listingId: 'l-1',
      sellerId: 'owner-1',
      buyerId: 'buyer-2',
      orderType: OrderType.PURCHASE,
      status: OrderStatus.REQUESTED,
      listing: { id: 'l-1', title: 'Algorithms' },
    });

    await expect(
      service.updateStatus('o-1', 'buyer-2', { status: OrderStatus.ACCEPTED }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects invalid state transition REQUESTED -> COMPLETED', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'o-1',
      listingId: 'l-1',
      sellerId: 'owner-1',
      buyerId: 'buyer-2',
      orderType: OrderType.PURCHASE,
      status: OrderStatus.REQUESTED,
      listing: { id: 'l-1', title: 'Algorithms' },
    });

    await expect(
      service.updateStatus('o-1', 'owner-1', { status: OrderStatus.COMPLETED }),
    ).rejects.toThrow(BadRequestException);
  });
});
