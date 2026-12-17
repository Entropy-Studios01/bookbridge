import { Injectable, NotFoundException } from '@nestjs/common';
import { ListingStatus, ReportStatus, UserStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ModerateListingDto, ModerateReportDto, ModerateUserDto } from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [activeUsers, availableListings, openReports, totalOrders] =
      await this.prisma.$transaction([
        this.prisma.user.count({ where: { deletedAt: null, status: UserStatus.ACTIVE } }),
        this.prisma.listing.count({ where: { deletedAt: null, status: ListingStatus.AVAILABLE } }),
        this.prisma.report.count({ where: { status: ReportStatus.OPEN } }),
        this.prisma.orderRequest.count(),
      ]);

    return {
      activeUsers,
      availableListings,
      openReports,
      totalOrders,
    };
  }

  listReports(status?: ReportStatus) {
    return this.prisma.report.findMany({
      where: status ? { status } : undefined,
      include: {
        reporter: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async moderateReport(adminId: string, reportId: string, dto: ModerateReportDto) {
    const existing = await this.prisma.report.findUnique({ where: { id: reportId } });
    if (!existing) {
      throw new NotFoundException('Report not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.report.update({
        where: { id: reportId },
        data: { status: dto.status },
      });

      await tx.adminAuditLog.create({
        data: {
          adminId,
          action: `REPORT_${dto.status}`,
          targetType: 'REPORT',
          targetId: reportId,
          notes: dto.notes?.trim() || null,
        },
      });

      return updated;
    });
  }

  async moderateListing(adminId: string, listingId: string, dto: ModerateListingDto) {
    const existing = await this.prisma.listing.findFirst({
      where: { id: listingId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Listing not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.listing.update({
        where: { id: listingId },
        data: {
          status: dto.status,
          ...(dto.status === ListingStatus.REMOVED ? { deletedAt: new Date() } : {}),
        },
      });

      await tx.adminAuditLog.create({
        data: {
          adminId,
          action: `LISTING_${dto.status}`,
          targetType: 'LISTING',
          targetId: listingId,
          notes: dto.notes?.trim() || null,
        },
      });

      return updated;
    });
  }

  async moderateUser(adminId: string, userId: string, dto: ModerateUserDto) {
    const existing = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { status: dto.status },
        select: { id: true, name: true, email: true, role: true, status: true },
      });

      await tx.adminAuditLog.create({
        data: {
          adminId,
          action: `USER_${dto.status}`,
          targetType: 'USER',
          targetId: userId,
          notes: dto.notes?.trim() || null,
        },
      });

      return updated;
    });
  }

  listAuditLogs() {
    return this.prisma.adminAuditLog.findMany({
      include: {
        admin: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
