import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async createWithClient(
    tx: Prisma.TransactionClient,
    params: {
      userId: string;
      type: NotificationType;
      payload: Prisma.InputJsonValue;
      dedupeKey?: string;
    },
  ): Promise<void> {
    if (params.dedupeKey && typeof tx.notification.findUnique === 'function') {
      const existing = await tx.notification
        .findUnique({
          where: { dedupeKey: params.dedupeKey },
          select: { id: true },
        })
        .catch(() => null);
      if (existing) {
        return;
      }
    }

    try {
      await tx.notification.create({
        data: {
          userId: params.userId,
          type: params.type,
          payload: params.payload,
          ...(params.dedupeKey ? { dedupeKey: params.dedupeKey } : {}),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        params.dedupeKey
      ) {
        return;
      }
      throw error;
    }
  }

  async listForUser(userId: string, options?: { unreadOnly?: boolean; limit?: number }) {
    const take = Math.min(Math.max(Number(options?.limit) || 50, 1), 100);
    return this.prisma.notification.findMany({
      where: {
        userId,
        ...(options?.unreadOnly ? { readAt: null } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  async getUnreadCount(userId: string): Promise<{ unreadCount: number }> {
    const unreadCount = await this.prisma.notification.count({
      where: { userId, readAt: null },
    });
    return { unreadCount };
  }

  async markRead(notificationId: string, userId: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!existing) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: existing.readAt ?? new Date() },
    });
  }

  async markAllRead(userId: string): Promise<{ updated: number }> {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });

    return { updated: result.count };
  }
}
