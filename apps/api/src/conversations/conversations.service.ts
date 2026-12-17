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

    const existing = await this.prisma.conversation.findUnique({
      where: {
        listingId_buyerOrRequesterId: {
          listingId: listing.id,
          buyerOrRequesterId: userId,
        },
      },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.conversation.create({
      data: {
        listingId: listing.id,
        buyerOrRequesterId: userId,
        ownerId: listing.ownerId,
      },
    });
  }

  async listMine(userId: string) {
    return this.prisma.conversation.findMany({
      where: {
        OR: [{ buyerOrRequesterId: userId }, { ownerId: userId }],
      },
      include: {
        listing: {
          select: { id: true, title: true, listingType: true, priceInr: true, status: true },
        },
        buyerOrRequester: { select: { id: true, name: true, avatarUrl: true } },
        owner: { select: { id: true, name: true, avatarUrl: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getMessages(conversationId: string, userId: string) {
    await this.assertParticipant(conversationId, userId);

    return this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
  }

  async sendMessage(conversationId: string, userId: string, dto: SendMessageDto) {
    const conversation = await this.assertParticipant(conversationId, userId);
    const recipientId =
      conversation.ownerId === userId ? conversation.buyerOrRequesterId : conversation.ownerId;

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

      await this.notificationsService.createWithClient(tx, {
        userId: recipientId,
        type: NotificationType.NEW_MESSAGE,
        payload: {
          conversationId,
          listingId: conversation.listingId,
        },
      });

      return message;
    });
  }

  private async assertParticipant(conversationId: string, userId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (conversation.buyerOrRequesterId !== userId && conversation.ownerId !== userId) {
      throw new ForbiddenException('You are not a participant in this conversation');
    }

    return conversation;
  }
}
