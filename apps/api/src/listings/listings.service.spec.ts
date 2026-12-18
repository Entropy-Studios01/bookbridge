import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { BookCondition, ListingStatus, ListingType, UserRole } from '@prisma/client';
import { StorageAdapter } from '../common/storage/storage.adapter';
import { PrismaService } from '../prisma/prisma.service';
import { ListingsService } from './listings.service';

describe('ListingsService', () => {
  let service: ListingsService;
  let prisma: {
    listing: {
      findMany: jest.Mock;
      count: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    book: { findUnique: jest.Mock };
    listingImage: { create: jest.Mock; findFirst: jest.Mock; delete: jest.Mock };
    listingView: { create: jest.Mock; findMany: jest.Mock };
    userPreference: { findUnique: jest.Mock };
    userProfile: { findUnique: jest.Mock };
    wishlistItem: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };
  let storageAdapter: jest.Mocked<StorageAdapter>;

  beforeEach(() => {
    prisma = {
      listing: {
        findMany: jest.fn(),
        count: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      book: { findUnique: jest.fn() },
      listingImage: { create: jest.fn(), findFirst: jest.fn(), delete: jest.fn() },
      listingView: {
        create: jest.fn().mockResolvedValue({}),
        findMany: jest.fn().mockResolvedValue([]),
      },
      userPreference: { findUnique: jest.fn().mockResolvedValue(null) },
      userProfile: { findUnique: jest.fn().mockResolvedValue(null) },
      wishlistItem: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    storageAdapter = {
      saveImage: jest.fn(),
      deleteFile: jest.fn(),
    };

    service = new ListingsService(prisma as unknown as PrismaService, storageAdapter);
  });

  it('requires priceInr for SALE listings and rejects priceInr for DONATION listings', async () => {
    await expect(
      service.create('user-1', {
        listingType: ListingType.SALE,
        title: 'Physics Book',
        author: 'HC Verma',
        subject: 'Physics',
        description: 'Very clean textbook used for 1 semester.',
        condition: BookCondition.GOOD,
        city: 'Pune',
        state: 'Maharashtra',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create('user-1', {
        listingType: ListingType.DONATION,
        title: 'Physics Book',
        author: 'HC Verma',
        subject: 'Physics',
        description: 'Very clean textbook free for needy student.',
        condition: BookCondition.GOOD,
        priceInr: 100,
        city: 'Pune',
        state: 'Maharashtra',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents non-owner non-admin from updating someone else listing (IDOR protection)', async () => {
    prisma.listing.findFirst.mockResolvedValue({
      id: 'listing-1',
      ownerId: 'owner-1',
      listingType: ListingType.SALE,
      priceInr: 300,
      negotiable: false,
      status: ListingStatus.AVAILABLE,
      deletedAt: null,
    });

    await expect(
      service.update(
        'listing-1',
        { id: 'attacker-2', email: 'a@b.com', roles: [UserRole.BUYER, UserRole.SELLER] },
        { title: 'Hacked Title' },
      ),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.remove('listing-1', {
        id: 'attacker-2',
        email: 'a@b.com',
        roles: [UserRole.BUYER, UserRole.SELLER],
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows owner to soft-delete own listing cleanly', async () => {
    prisma.listing.findFirst.mockResolvedValue({
      id: 'listing-1',
      ownerId: 'owner-1',
    });
    prisma.listing.update.mockResolvedValue({ id: 'listing-1' });

    const res = await service.remove('listing-1', {
      id: 'owner-1',
      email: 'owner@b.com',
      roles: [UserRole.BUYER, UserRole.SELLER],
    });
    expect(res.message).toContain('deleted');
    expect(prisma.listing.update).toHaveBeenCalledWith({
      where: { id: 'listing-1' },
      data: {
        status: ListingStatus.REMOVED,
        deletedAt: expect.any(Date),
      },
    });
  });

  it('rejects discovery queries where minPrice > maxPrice', async () => {
    await expect(
      service.discover({
        minPrice: 500,
        maxPrice: 200,
        page: 1,
        limit: 20,
        sort: 'newest' as never,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('suggests subject, condition checklist, and real market price range from comparable listings', async () => {
    prisma.listing.findMany.mockResolvedValue([
      { priceInr: 400 },
      { priceInr: 550 },
      { priceInr: 700 },
    ]);

    const suggestion = await service.suggestMetadata({
      title: 'Introduction to Algorithms',
      author: 'Thomas Cormen',
      condition: BookCondition.VERY_GOOD,
    });

    expect(suggestion.suggestedSubject).toBe('Computer Science');
    expect(suggestion.suggestedCourseOrExam).toBe('B.Tech CSE / GATE CS');
    expect(suggestion.suggestedPriceRangeInr).toEqual({
      min: 400,
      median: 550,
      max: 700,
      sampleSize: 3,
    });
    expect(suggestion.conditionChecklist.length).toBeGreaterThan(0);
  });

  it('prioritizes personalized recommendations using user interests and backfills safely', async () => {
    prisma.userPreference.findUnique.mockResolvedValue({ interests: ['Physics'] });
    prisma.listing.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

    const rows = await service.getRecommendations('user-1', 6);
    expect(rows).toEqual([]);
    expect(prisma.listing.findMany).toHaveBeenCalledTimes(2);
  });
});
