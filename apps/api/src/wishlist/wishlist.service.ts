import { Injectable, NotFoundException } from '@nestjs/common';
import { ListingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async listMine(userId: string) {
    const wishlist = await this.prisma.wishlist.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!wishlist) return [];

    const items = await this.prisma.wishlistItem.findMany({
      where: {
        wishlistId: wishlist.id,
        listing: { deletedAt: null, status: { not: ListingStatus.REMOVED } },
      },
      include: {
        listing: {
          include: {
            images: { orderBy: { sortOrder: 'asc' }, take: 1 },
            owner: {
              select: {
                id: true,
                emailVerifiedAt: true,
                profile: { select: { name: true, avatarUrl: true, city: true, state: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return items.map((item) => ({
      ...item,
      listing: {
        ...item.listing,
        owner: {
          id: item.listing.owner.id,
          name: item.listing.owner.profile?.name ?? 'Reader',
          avatarUrl: item.listing.owner.profile?.avatarUrl ?? null,
          city: item.listing.owner.profile?.city ?? null,
          state: item.listing.owner.profile?.state ?? null,
          emailVerified: Boolean(item.listing.owner.emailVerifiedAt),
        },
      },
    }));
  }

  async add(userId: string, listingId: string) {
    const listing = await this.prisma.listing.findFirst({
      where: { id: listingId, deletedAt: null, status: { not: ListingStatus.REMOVED } },
      select: { id: true },
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    const wishlist = await this.prisma.wishlist.upsert({
      where: { userId },
      update: {},
      create: { userId },
      select: { id: true },
    });

    return this.prisma.wishlistItem.upsert({
      where: { wishlistId_listingId: { wishlistId: wishlist.id, listingId } },
      update: {},
      create: { wishlistId: wishlist.id, listingId },
    });
  }

  async remove(userId: string, listingId: string): Promise<{ message: string }> {
    const wishlist = await this.prisma.wishlist.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (wishlist) {
      await this.prisma.wishlistItem.deleteMany({
        where: { wishlistId: wishlist.id, listingId },
      });
    }

    return { message: 'Removed from wishlist' };
  }
}
