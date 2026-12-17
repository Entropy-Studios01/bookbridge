import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ListingStatus, ListingType, OrderRequestStatus, RequestType } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: {
    listing: { findFirst: jest.Mock; update: jest.Mock };
    orderRequest: {
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let notifications: { createWithClient: jest.Mock };

  beforeEach(() => {
    prisma = {
      listing: { findFirst: jest.fn(), update: jest.fn() },
      orderRequest: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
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

  it('prevents requester from accepting their own order', async () => {
    prisma.orderRequest.findUnique.mockResolvedValue({
      id: 'o-1',
      listingId: 'l-1',
      ownerId: 'owner-1',
      requesterId: 'buyer-2',
      requestType: RequestType.PURCHASE,
      status: OrderRequestStatus.REQUESTED,
      listing: { id: 'l-1', title: 'Algorithms' },
    });

    await expect(
      service.updateStatus('o-1', 'buyer-2', { status: OrderRequestStatus.ACCEPTED }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects invalid state transition REQUESTED -> COMPLETED', async () => {
    prisma.orderRequest.findUnique.mockResolvedValue({
      id: 'o-1',
      listingId: 'l-1',
      ownerId: 'owner-1',
      requesterId: 'buyer-2',
      requestType: RequestType.PURCHASE,
      status: OrderRequestStatus.REQUESTED,
      listing: { id: 'l-1', title: 'Algorithms' },
    });

    await expect(
      service.updateStatus('o-1', 'owner-1', { status: OrderRequestStatus.COMPLETED }),
    ).rejects.toThrow(BadRequestException);
  });
});
