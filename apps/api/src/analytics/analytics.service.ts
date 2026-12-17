import { Injectable } from '@nestjs/common';
import {
  BookCondition,
  ExchangeProposalStatus,
  ListingStatus,
  ListingType,
  OrderStatus,
  PaymentStatus,
  ReportStatus,
  StudentVerificationStatus,
  UserStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.REQUESTED,
  OrderStatus.ACCEPTED,
  OrderStatus.CONFIRMED,
  OrderStatus.READY_FOR_PICKUP,
  OrderStatus.SHIPPED,
];

export interface PlatformAnalytics {
  users: {
    totalActive: number;
    verifiedEmails: number;
    studentVerified: number;
  };
  listings: {
    totalAvailable: number;
    byType: Record<ListingType, number>;
    byCondition: Record<BookCondition, number>;
  };
  orders: {
    total: number;
    byStatus: Record<OrderStatus, number>;
    capturedRevenueInr: number;
  };
  exchanges: {
    total: number;
    completed: number;
  };
  moderation: {
    openReports: number;
    resolvedReports: number;
    totalAuditLogs: number;
  };
  colleges: {
    totalColleges: number;
  };
}

export interface MyDashboardSummary {
  myActiveListings: number;
  totalListingViews: number;
  incomingOrdersPending: number;
  outgoingOrdersActive: number;
  unreadNotifications: number;
  wishlistCount: number;
  activeConversations: number;
}

function buildEnumCountMap<K extends string, R extends { _count: { _all: number } }>(
  keys: readonly K[],
  rows: R[],
  getKey: (row: R) => K,
): Record<K, number> {
  const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
  for (const row of rows) {
    counts[getKey(row)] = row._count._all;
  }
  return counts;
}

/**
 * Provides live PostgreSQL-backed platform analytics and per-user dashboard metrics.
 */
@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPlatformAnalytics(): Promise<PlatformAnalytics> {
    const [
      totalActiveUsers,
      verifiedEmails,
      studentVerified,
      totalAvailableListings,
      listingTypeGroups,
      listingConditionGroups,
      totalOrders,
      orderStatusGroups,
      capturedPayments,
      totalExchanges,
      completedExchanges,
      openReports,
      resolvedReports,
      totalAuditLogs,
      totalColleges,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { deletedAt: null, status: UserStatus.ACTIVE },
      }),
      this.prisma.user.count({
        where: { deletedAt: null, emailVerifiedAt: { not: null } },
      }),
      this.prisma.user.count({
        where: {
          deletedAt: null,
          studentVerifications: { some: { status: StudentVerificationStatus.APPROVED } },
        },
      }),
      this.prisma.listing.count({
        where: { deletedAt: null, status: ListingStatus.AVAILABLE },
      }),
      this.prisma.listing.groupBy({
        by: ['listingType'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.listing.groupBy({
        by: ['condition'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.order.count(),
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.paymentTransaction.aggregate({
        where: { status: PaymentStatus.CAPTURED },
        _sum: { amountInr: true },
      }),
      this.prisma.exchangeProposal.count(),
      this.prisma.exchangeProposal.count({
        where: { status: ExchangeProposalStatus.COMPLETED },
      }),
      this.prisma.report.count({
        where: { status: ReportStatus.OPEN },
      }),
      this.prisma.report.count({
        where: { status: ReportStatus.RESOLVED },
      }),
      this.prisma.adminAuditLog.count(),
      this.prisma.college.count(),
    ]);

    return {
      users: {
        totalActive: totalActiveUsers,
        verifiedEmails,
        studentVerified,
      },
      listings: {
        totalAvailable: totalAvailableListings,
        byType: buildEnumCountMap(
          Object.values(ListingType),
          listingTypeGroups,
          (row) => row.listingType,
        ),
        byCondition: buildEnumCountMap(
          Object.values(BookCondition),
          listingConditionGroups,
          (row) => row.condition,
        ),
      },
      orders: {
        total: totalOrders,
        byStatus: buildEnumCountMap(
          Object.values(OrderStatus),
          orderStatusGroups,
          (row) => row.status,
        ),
        capturedRevenueInr: capturedPayments._sum.amountInr ?? 0,
      },
      exchanges: {
        total: totalExchanges,
        completed: completedExchanges,
      },
      moderation: {
        openReports,
        resolvedReports,
        totalAuditLogs,
      },
      colleges: {
        totalColleges,
      },
    };
  }

  async getMyDashboardSummary(userId: string): Promise<MyDashboardSummary> {
    const [
      myActiveListings,
      totalListingViews,
      incomingOrdersPending,
      outgoingOrdersActive,
      unreadNotifications,
      wishlistCount,
      activeConversations,
    ] = await Promise.all([
      this.prisma.listing.count({
        where: {
          ownerId: userId,
          deletedAt: null,
          status: ListingStatus.AVAILABLE,
        },
      }),
      this.prisma.listingView.count({
        where: {
          listing: {
            ownerId: userId,
            deletedAt: null,
          },
        },
      }),
      this.prisma.order.count({
        where: {
          sellerId: userId,
          status: OrderStatus.REQUESTED,
        },
      }),
      this.prisma.order.count({
        where: {
          buyerId: userId,
          status: { in: ACTIVE_ORDER_STATUSES },
        },
      }),
      this.prisma.notification.count({
        where: {
          userId,
          readAt: null,
        },
      }),
      this.prisma.wishlistItem.count({
        where: {
          wishlist: { userId },
          listing: {
            deletedAt: null,
            status: { not: ListingStatus.REMOVED },
          },
        },
      }),
      this.prisma.conversation.count({
        where: {
          participants: { some: { userId } },
        },
      }),
    ]);

    return {
      myActiveListings,
      totalListingViews,
      incomingOrdersPending,
      outgoingOrdersActive,
      unreadNotifications,
      wishlistCount,
      activeConversations,
    };
  }
}
