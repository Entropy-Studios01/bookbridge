import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType, OrderRequestStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/reviews.dto';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(reviewerId: string, dto: CreateReviewDto) {
    const order = await this.prisma.orderRequest.findUnique({
      where: { id: dto.orderRequestId },
    });

    if (!order) {
      throw new NotFoundException('Order/request not found');
    }

    if (order.requesterId !== reviewerId && order.ownerId !== reviewerId) {
      throw new ForbiddenException('You can only review interactions you participated in');
    }

    if (order.status !== OrderRequestStatus.COMPLETED) {
      throw new BadRequestException('Reviews can only be submitted after interaction completion');
    }

    const reviewedUserId = order.requesterId === reviewerId ? order.ownerId : order.requesterId;

    const existing = await this.prisma.review.findUnique({
      where: {
        reviewerId_orderRequestId: {
          reviewerId,
          orderRequestId: order.id,
        },
      },
    });

    if (existing) {
      throw new ConflictException('You have already reviewed this interaction');
    }

    return this.prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          reviewerId,
          reviewedUserId,
          orderRequestId: order.id,
          rating: dto.rating,
          comment: dto.comment?.trim() || null,
        },
      });

      await this.notificationsService.createWithClient(tx, {
        userId: reviewedUserId,
        type: NotificationType.REVIEW_RECEIVED,
        payload: {
          reviewId: review.id,
          rating: dto.rating,
        },
      });

      return review;
    });
  }

  async listForUser(userId: string) {
    const [reviews, aggregate] = await Promise.all([
      this.prisma.review.findMany({
        where: { reviewedUserId: userId },
        include: {
          reviewer: { select: { id: true, name: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.review.aggregate({
        where: { reviewedUserId: userId },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    return {
      averageRating: aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(2)) : null,
      totalReviews: aggregate._count.rating,
      items: reviews,
    };
  }
}
