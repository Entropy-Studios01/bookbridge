import { NotFoundException } from '@nestjs/common';
import { NotificationType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prisma: {
    notification: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      notification: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };
    service = new NotificationsService(prisma as unknown as PrismaService);
  });

  it('creates a notification inside an existing Prisma transaction client', async () => {
    const createMock = jest.fn().mockResolvedValue({});
    const tx = { notification: { create: createMock } } as unknown as Prisma.TransactionClient;

    await service.createWithClient(tx, {
      userId: 'user-1',
      type: NotificationType.ORDER_REQUEST_CREATED,
      payload: { orderId: 'order-1' },
    });

    expect(createMock).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        type: NotificationType.ORDER_REQUEST_CREATED,
        payload: { orderId: 'order-1' },
      },
    });
  });

  it('throws NotFoundException when marking another user or missing notification read', async () => {
    prisma.notification.findFirst.mockResolvedValue(null);
    await expect(service.markRead('notif-1', 'user-1')).rejects.toThrow(NotFoundException);
  });

  it('marks all unread notifications as read and returns updated count', async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 3 });
    await expect(service.markAllRead('user-1')).resolves.toEqual({ updated: 3 });
  });
});
