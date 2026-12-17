import { BadRequestException } from '@nestjs/common';
import { ExchangeProposalStatus, ListingStatus, ListingType } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { ExchangesService } from './exchanges.service';

describe('ExchangesService', () => {
  let service: ExchangesService;
  let prisma: {
    listing: { findFirst: jest.Mock; updateMany: jest.Mock };
    exchangeProposal: { create: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
    $transaction: jest.Mock;
  };
  let notifications: { createWithClient: jest.Mock };

  beforeEach(() => {
    prisma = {
      listing: { findFirst: jest.fn(), updateMany: jest.fn() },
      exchangeProposal: { create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
      $transaction: jest.fn(async (cb: (tx: typeof prisma) => unknown) => cb(prisma)),
    };
    notifications = { createWithClient: jest.fn().mockResolvedValue(undefined) };
    service = new ExchangesService(
      prisma as unknown as PrismaService,
      notifications as unknown as NotificationsService,
    );
  });

  it('rejects proposing exchange against a non-EXCHANGE listing', async () => {
    prisma.listing.findFirst
      .mockResolvedValueOnce({
        id: 'target-1',
        ownerId: 'owner-1',
        listingType: ListingType.SALE,
        status: ListingStatus.AVAILABLE,
      })
      .mockResolvedValueOnce({
        id: 'offered-1',
        ownerId: 'proposer-2',
        listingType: ListingType.EXCHANGE,
        status: ListingStatus.AVAILABLE,
      });

    await expect(
      service.createProposal('target-1', 'proposer-2', { offeredListingId: 'offered-1' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('requires both parties to confirm before marking exchange COMPLETED', async () => {
    prisma.exchangeProposal.findUnique.mockResolvedValue({
      id: 'ex-1',
      listingId: 'l-1',
      offeredListingId: 'l-2',
      proposerId: 'proposer-2',
      status: ExchangeProposalStatus.ACCEPTED,
      proposerConfirmed: false,
      ownerConfirmed: false,
      listing: { id: 'l-1', ownerId: 'owner-1', title: 'Organic Chem' },
    });
    prisma.exchangeProposal.update.mockResolvedValue({
      id: 'ex-1',
      status: ExchangeProposalStatus.ACCEPTED,
      proposerConfirmed: true,
      ownerConfirmed: false,
    });

    const firstConfirm = await service.updateStatus('ex-1', 'proposer-2', {
      status: ExchangeProposalStatus.COMPLETED,
    });

    expect(firstConfirm.status).toBe(ExchangeProposalStatus.ACCEPTED);
    expect(prisma.listing.updateMany).not.toHaveBeenCalled();
  });
});
