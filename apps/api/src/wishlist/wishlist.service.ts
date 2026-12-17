import { Injectable, NotFoundException } from '@nestjs/common';
import { ListingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async listMine(userId: string) {
    return this.prisma.wishlistItem.findMany({
      where: {
        userId,
        listing: { deletedAt: null, status: { not: ListingStatus.REMOVED } },
      },
      include: {
        listing: {
          include: {
            images: { orderBy: { sortOrder: 'asc' }, take: 1 },
            owner: { select: { id: true, name: true, city: true, state: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async add(userId: string, listingId: string) {
    const listing = await this.prisma.listing.findFirst({
      where: { id: listingId, deletedAt: null, status: { not: ListingStatus.REMOVED } },
      select: { id: true },
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    return this.prisma.wishlistItem.upsert({
      where: { userId_listingId: { userId, listingId } },
      update: {},
      create: { userId, listingId },
    });
  }

  async remove(userId: string, listingId: string): Promise<{ message: string }> {
    await this.prisma.wishlistItem.deleteMany({
      where: { userId, listingId },
    });

    return { message: 'Removed from wishlist' };
  }
}
