import { ForbiddenException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConversationsService } from './conversations.service';

describe('ConversationsService', () => {
  it('blocks non-participants from reading or sending messages', async () => {
    const prisma = {
      conversation: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'conv-1',
          listingId: 'l-1',
          participants: [{ userId: 'buyer-1' }, { userId: 'owner-2' }],
        }),
      },
    } as unknown as PrismaService;

    const service = new ConversationsService(prisma, {
      createWithClient: jest.fn(),
    } as unknown as NotificationsService);

    await expect(service.getMessages('conv-1', 'intruder-3')).rejects.toThrow(ForbiddenException);
    await expect(
      service.sendMessage('conv-1', 'intruder-3', { messageText: 'Hello' }),
    ).rejects.toThrow(ForbiddenException);
  });
});
