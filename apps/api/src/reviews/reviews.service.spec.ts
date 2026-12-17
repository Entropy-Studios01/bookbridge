import { BadRequestException } from '@nestjs/common';
import { OrderRequestStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  it('rejects review when interaction is not COMPLETED', async () => {
    const prisma = {
      orderRequest: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'ord-1',
          requesterId: 'buyer-1',
          ownerId: 'owner-2',
          status: OrderRequestStatus.ACCEPTED,
        }),
      },
    } as unknown as PrismaService;

    const service = new ReviewsService(prisma, {
      createWithClient: jest.fn(),
    } as unknown as NotificationsService);

    await expect(
      service.create('buyer-1', { orderRequestId: 'ord-1', rating: 5, comment: 'Great' }),
    ).rejects.toThrow(BadRequestException);
  });
});
