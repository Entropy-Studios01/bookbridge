import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WishlistService } from './wishlist.service';

describe('WishlistService', () => {
  let service: WishlistService;
  let prisma: {
    wishlist: { findUnique: jest.Mock; upsert: jest.Mock };
    wishlistItem: { findMany: jest.Mock; upsert: jest.Mock; deleteMany: jest.Mock };
    listing: { findFirst: jest.Mock };
  };

  beforeEach(() => {
    prisma = {
      wishlist: { findUnique: jest.fn(), upsert: jest.fn() },
      wishlistItem: { findMany: jest.fn(), upsert: jest.fn(), deleteMany: jest.fn() },
      listing: { findFirst: jest.fn() },
    };
    service = new WishlistService(prisma as unknown as PrismaService);
  });

  it('returns empty array when user has no wishlist yet', async () => {
    prisma.wishlist.findUnique.mockResolvedValue(null);
    await expect(service.listMine('user-1')).resolves.toEqual([]);
  });

  it('throws NotFoundException when adding a missing or removed listing', async () => {
    prisma.listing.findFirst.mockResolvedValue(null);
    await expect(service.add('user-1', 'listing-missing')).rejects.toThrow(NotFoundException);
  });

  it('upserts wishlist and wishlistItem when adding a valid listing', async () => {
    prisma.listing.findFirst.mockResolvedValue({ id: 'listing-1' });
    prisma.wishlist.upsert.mockResolvedValue({ id: 'wl-1' });
    prisma.wishlistItem.upsert.mockResolvedValue({ wishlistId: 'wl-1', listingId: 'listing-1' });

    const res = await service.add('user-1', 'listing-1');
    expect(res).toEqual({ wishlistId: 'wl-1', listingId: 'listing-1' });
    expect(prisma.wishlistItem.upsert).toHaveBeenCalledTimes(1);
  });

  it('removes listing from wishlist idempotently', async () => {
    prisma.wishlist.findUnique.mockResolvedValue({ id: 'wl-1' });
    prisma.wishlistItem.deleteMany.mockResolvedValue({ count: 1 });

    await expect(service.remove('user-1', 'listing-1')).resolves.toEqual({
      message: 'Removed from wishlist',
    });
    expect(prisma.wishlistItem.deleteMany).toHaveBeenCalledWith({
      where: { wishlistId: 'wl-1', listingId: 'listing-1' },
    });
  });
});
