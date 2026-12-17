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
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  function createMockPrisma() {
    return {
      user: {
        count: jest.fn(),
      },
      listing: {
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      listingView: {
        count: jest.fn(),
      },
      order: {
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      paymentTransaction: {
        aggregate: jest.fn(),
      },
      exchangeProposal: {
        count: jest.fn(),
      },
      report: {
        count: jest.fn(),
      },
      adminAuditLog: {
        count: jest.fn(),
      },
      college: {
        count: jest.fn(),
      },
      notification: {
        count: jest.fn(),
      },
      wishlistItem: {
        count: jest.fn(),
      },
      conversation: {
        count: jest.fn(),
      },
    };
  }

  describe('getPlatformAnalytics', () => {
    it('aggregates live platform counts, groupBys, and captured revenue', async () => {
      const mockPrisma = createMockPrisma();
      mockPrisma.user.count
        .mockResolvedValueOnce(120)
        .mockResolvedValueOnce(95)
        .mockResolvedValueOnce(40);
      mockPrisma.listing.count.mockResolvedValueOnce(85);
      mockPrisma.listing.groupBy
        .mockResolvedValueOnce([
          { listingType: ListingType.SALE, _count: { _all: 50 } },
          { listingType: ListingType.DONATION, _count: { _all: 25 } },
        ])
        .mockResolvedValueOnce([
          { condition: BookCondition.LIKE_NEW, _count: { _all: 30 } },
          { condition: BookCondition.GOOD, _count: { _all: 45 } },
        ]);
      mockPrisma.order.count.mockResolvedValueOnce(64);
      mockPrisma.order.groupBy.mockResolvedValueOnce([
        { status: OrderStatus.REQUESTED, _count: { _all: 10 } },
        { status: OrderStatus.COMPLETED, _count: { _all: 42 } },
      ]);
      mockPrisma.paymentTransaction.aggregate.mockResolvedValueOnce({
        _sum: { amountInr: 18500 },
      });
      mockPrisma.exchangeProposal.count.mockResolvedValueOnce(19).mockResolvedValueOnce(11);
      mockPrisma.report.count.mockResolvedValueOnce(3).mockResolvedValueOnce(14);
      mockPrisma.adminAuditLog.count.mockResolvedValueOnce(27);
      mockPrisma.college.count.mockResolvedValueOnce(12);

      const service = new AnalyticsService(mockPrisma as unknown as PrismaService);
      const result = await service.getPlatformAnalytics();

      expect(result).toEqual({
        users: {
          totalActive: 120,
          verifiedEmails: 95,
          studentVerified: 40,
        },
        listings: {
          totalAvailable: 85,
          byType: {
            [ListingType.SALE]: 50,
            [ListingType.DONATION]: 25,
            [ListingType.EXCHANGE]: 0,
          },
          byCondition: {
            [BookCondition.LIKE_NEW]: 30,
            [BookCondition.VERY_GOOD]: 0,
            [BookCondition.GOOD]: 45,
            [BookCondition.ACCEPTABLE]: 0,
          },
        },
        orders: {
          total: 64,
          byStatus: {
            [OrderStatus.REQUESTED]: 10,
            [OrderStatus.ACCEPTED]: 0,
            [OrderStatus.CONFIRMED]: 0,
            [OrderStatus.READY_FOR_PICKUP]: 0,
            [OrderStatus.SHIPPED]: 0,
            [OrderStatus.COMPLETED]: 42,
            [OrderStatus.CANCELLED]: 0,
            [OrderStatus.DISPUTED]: 0,
          },
          capturedRevenueInr: 18500,
        },
        exchanges: {
          total: 19,
          completed: 11,
        },
        moderation: {
          openReports: 3,
          resolvedReports: 14,
          totalAuditLogs: 27,
        },
        colleges: {
          totalColleges: 12,
        },
      });

      expect(mockPrisma.user.count).toHaveBeenNthCalledWith(1, {
        where: { deletedAt: null, status: UserStatus.ACTIVE },
      });
      expect(mockPrisma.user.count).toHaveBeenNthCalledWith(2, {
        where: { deletedAt: null, emailVerifiedAt: { not: null } },
      });
      expect(mockPrisma.user.count).toHaveBeenNthCalledWith(3, {
        where: {
          deletedAt: null,
          studentVerifications: { some: { status: StudentVerificationStatus.APPROVED } },
        },
      });

      expect(mockPrisma.listing.count).toHaveBeenCalledWith({
        where: { deletedAt: null, status: ListingStatus.AVAILABLE },
      });
      expect(mockPrisma.listing.groupBy).toHaveBeenNthCalledWith(1, {
        by: ['listingType'],
        where: { deletedAt: null },
        _count: { _all: true },
      });
      expect(mockPrisma.listing.groupBy).toHaveBeenNthCalledWith(2, {
        by: ['condition'],
        where: { deletedAt: null },
        _count: { _all: true },
      });

      expect(mockPrisma.order.count).toHaveBeenCalledWith();
      expect(mockPrisma.order.groupBy).toHaveBeenCalledWith({
        by: ['status'],
        _count: { _all: true },
      });
      expect(mockPrisma.paymentTransaction.aggregate).toHaveBeenCalledWith({
        where: { status: PaymentStatus.CAPTURED },
        _sum: { amountInr: true },
      });

      expect(mockPrisma.exchangeProposal.count).toHaveBeenNthCalledWith(1);
      expect(mockPrisma.exchangeProposal.count).toHaveBeenNthCalledWith(2, {
        where: { status: ExchangeProposalStatus.COMPLETED },
      });

      expect(mockPrisma.report.count).toHaveBeenNthCalledWith(1, {
        where: { status: ReportStatus.OPEN },
      });
      expect(mockPrisma.report.count).toHaveBeenNthCalledWith(2, {
        where: { status: ReportStatus.RESOLVED },
      });
      expect(mockPrisma.adminAuditLog.count).toHaveBeenCalledWith();
      expect(mockPrisma.college.count).toHaveBeenCalledWith();
    });

    it('defaults capturedRevenueInr to 0 when there are no captured payments', async () => {
      const mockPrisma = createMockPrisma();
      mockPrisma.user.count.mockResolvedValue(0);
      mockPrisma.listing.count.mockResolvedValue(0);
      mockPrisma.listing.groupBy.mockResolvedValue([]);
      mockPrisma.order.count.mockResolvedValue(0);
      mockPrisma.order.groupBy.mockResolvedValue([]);
      mockPrisma.paymentTransaction.aggregate.mockResolvedValue({
        _sum: { amountInr: null },
      });
      mockPrisma.exchangeProposal.count.mockResolvedValue(0);
      mockPrisma.report.count.mockResolvedValue(0);
      mockPrisma.adminAuditLog.count.mockResolvedValue(0);
      mockPrisma.college.count.mockResolvedValue(0);

      const service = new AnalyticsService(mockPrisma as unknown as PrismaService);
      const result = await service.getPlatformAnalytics();

      expect(result.orders.capturedRevenueInr).toBe(0);
    });
  });

  describe('getMyDashboardSummary', () => {
    it('returns personal buyer, seller, and donor metrics scoped to userId', async () => {
      const mockPrisma = createMockPrisma();
      mockPrisma.listing.count.mockResolvedValueOnce(6);
      mockPrisma.listingView.count.mockResolvedValueOnce(142);
      mockPrisma.order.count.mockResolvedValueOnce(2).mockResolvedValueOnce(4);
      mockPrisma.notification.count.mockResolvedValueOnce(5);
      mockPrisma.wishlistItem.count.mockResolvedValueOnce(9);
      mockPrisma.conversation.count.mockResolvedValueOnce(3);

      const service = new AnalyticsService(mockPrisma as unknown as PrismaService);
      const result = await service.getMyDashboardSummary('user-123');

      expect(result).toEqual({
        myActiveListings: 6,
        totalListingViews: 142,
        incomingOrdersPending: 2,
        outgoingOrdersActive: 4,
        unreadNotifications: 5,
        wishlistCount: 9,
        activeConversations: 3,
      });

      expect(mockPrisma.listing.count).toHaveBeenCalledWith({
        where: {
          ownerId: 'user-123',
          deletedAt: null,
          status: ListingStatus.AVAILABLE,
        },
      });
      expect(mockPrisma.listingView.count).toHaveBeenCalledWith({
        where: {
          listing: {
            ownerId: 'user-123',
            deletedAt: null,
          },
        },
      });
      expect(mockPrisma.order.count).toHaveBeenNthCalledWith(1, {
        where: {
          sellerId: 'user-123',
          status: OrderStatus.REQUESTED,
        },
      });
      expect(mockPrisma.order.count).toHaveBeenNthCalledWith(2, {
        where: {
          buyerId: 'user-123',
          status: {
            in: [
              OrderStatus.REQUESTED,
              OrderStatus.ACCEPTED,
              OrderStatus.CONFIRMED,
              OrderStatus.READY_FOR_PICKUP,
              OrderStatus.SHIPPED,
            ],
          },
        },
      });
      expect(mockPrisma.notification.count).toHaveBeenCalledWith({
        where: {
          userId: 'user-123',
          readAt: null,
        },
      });
      expect(mockPrisma.wishlistItem.count).toHaveBeenCalledWith({
        where: {
          wishlist: { userId: 'user-123' },
          listing: {
            deletedAt: null,
            status: { not: ListingStatus.REMOVED },
          },
        },
      });
      expect(mockPrisma.conversation.count).toHaveBeenCalledWith({
        where: {
          participants: { some: { userId: 'user-123' } },
        },
      });
    });
  });
});
