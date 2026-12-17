import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ListingStatus, NotificationType } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateConversationDto, SendMessageDto } from './dto/conversations.dto';

@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async startOrGet(userId: string, dto: CreateConversationDto) {
    const listing = await this.prisma.listing.findFirst({
      where: {
        id: dto.listingId,
        deletedAt: null,
        status: { not: ListingStatus.REMOVED },
      },
      select: { id: true, ownerId: true, title: true },
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (listing.ownerId === userId) {
      throw new BadRequestException('You cannot start a conversation on your own listing');
    }

    await this.assertNotBlocked(userId, listing.ownerId);

    const existing = await this.prisma.conversation.findFirst({
      where: {
        listingId: listing.id,
        AND: [
          { participants: { some: { userId } } },
          { participants: { some: { userId: listing.ownerId } } },
        ],
      },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.conversation.create({
      data: {
        listingId: listing.id,
        participants: {
          create: [{ userId }, { userId: listing.ownerId }],
        },
      },
    });
  }

  async listMine(userId: string) {
    const rows = await this.prisma.conversation.findMany({
      where: {
        participants: { some: { userId } },
      },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            listingType: true,
            priceInr: true,
            status: true,
            ownerId: true,
          },
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                profile: { select: { name: true, avatarUrl: true } },
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });

    return rows.map((conv) => {
      const ownerPart = conv.participants.find((p) => p.userId === conv.listing.ownerId);
      const buyerPart = conv.participants.find((p) => p.userId !== conv.listing.ownerId);
      return {
        id: conv.id,
        listingId: conv.listingId,
        buyerOrRequesterId: buyerPart?.userId ?? '',
        ownerId: conv.listing.ownerId,
        updatedAt: conv.updatedAt,
        listing: conv.listing,
        buyerOrRequester: {
          id: buyerPart?.userId ?? '',
          name: buyerPart?.user.profile?.name ?? 'Reader',
          avatarUrl: buyerPart?.user.profile?.avatarUrl ?? null,
        },
        owner: {
          id: ownerPart?.userId ?? conv.listing.ownerId,
          name: ownerPart?.user.profile?.name ?? 'Owner',
          avatarUrl: ownerPart?.user.profile?.avatarUrl ?? null,
        },
        messages: conv.messages,
      };
    });
  }

  async getMessages(conversationId: string, userId: string) {
    await this.assertParticipant(conversationId, userId);

    return this.prisma.message.findMany({
      where: { conversationId },
      include: { attachments: true },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
  }

  async markRead(conversationId: string, userId: string): Promise<{ readAt: Date }> {
    await this.assertParticipant(conversationId, userId);
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.conversationParticipant.update({
        where: {
          conversationId_userId: {
            conversationId,
            userId,
          },
        },
        data: { lastReadAt: now },
      }),
      this.prisma.message.updateMany({
        where: {
          conversationId,
          senderId: { not: userId },
          readAt: null,
        },
        data: { readAt: now },
      }),
    ]);

    return { readAt: now };
  }

  async sendMessage(conversationId: string, userId: string, dto: SendMessageDto) {
    const conversation = await this.assertParticipant(conversationId, userId);
    const otherParticipants = conversation.participants.filter((p) => p.userId !== userId);

    for (const participant of otherParticipants) {
      await this.assertNotBlocked(userId, participant.userId);
    }

    return this.prisma.$transaction(async (tx) => {
      const message = await tx.message.create({
        data: {
          conversationId,
          senderId: userId,
          messageText: dto.messageText.trim(),
        },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      for (const participant of otherParticipants) {
        await this.notificationsService.createWithClient(tx, {
          userId: participant.userId,
          type: NotificationType.NEW_MESSAGE,
          payload: {
            conversationId,
            listingId: conversation.listingId,
          },
        });
      }

      return message;
    });
  }

  private async assertParticipant(conversationId: string, userId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: true },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const isParticipant = conversation.participants.some((p) => p.userId === userId);
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant in this conversation');
    }

    return conversation;
  }

  private async assertNotBlocked(userA: string, userB: string): Promise<void> {
    const block = await this.prisma.blockedUser.findFirst({
      where: {
        OR: [
          { blockerId: userA, blockedId: userB },
          { blockerId: userB, blockedId: userA },
        ],
      },
      select: { id: true },
    });

    if (block) {
      throw new ForbiddenException('Messaging is blocked between these users');
    }
  }
}
