import { BadRequestException } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  it('rejects review when interaction is not COMPLETED', async () => {
    const prisma = {
      order: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'ord-1',
          buyerId: 'buyer-1',
          sellerId: 'owner-2',
          status: OrderStatus.ACCEPTED,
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
