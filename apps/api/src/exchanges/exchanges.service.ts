import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  ExchangeProposalStatus,
  ListingStatus,
  ListingType,
  NotificationType,
} from '@prisma/client';
import { EmailService } from '../notifications/email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExchangeProposalDto, UpdateExchangeProposalStatusDto } from './dto/exchanges.dto';

@Injectable()
export class ExchangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    @Optional() private readonly emailService?: EmailService,
  ) {}

  async createProposal(
    targetListingId: string,
    proposerId: string,
    dto: CreateExchangeProposalDto,
  ) {
    if (targetListingId === dto.offeredListingId) {
      throw new BadRequestException('Target listing and offered listing cannot be the same');
    }

    const [targetListing, offeredListing] = await Promise.all([
      this.prisma.listing.findFirst({
        where: {
          id: targetListingId,
          deletedAt: null,
          status: ListingStatus.AVAILABLE,
        },
      }),
      this.prisma.listing.findFirst({
        where: {
          id: dto.offeredListingId,
          ownerId: proposerId,
          deletedAt: null,
          status: ListingStatus.AVAILABLE,
        },
      }),
    ]);

    if (!targetListing) {
      throw new NotFoundException('Target exchange listing not found or unavailable');
    }

    if (targetListing.listingType !== ListingType.EXCHANGE) {
      throw new BadRequestException('Target listing is not open for exchange');
    }

    if (targetListing.ownerId === proposerId) {
      throw new BadRequestException('You cannot propose an exchange on your own listing');
    }

    if (!offeredListing) {
      throw new BadRequestException(
        'Offered listing must exist, belong to you, and be currently available',
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const proposal = await tx.exchangeProposal.create({
        data: {
          listingId: targetListing.id,
          offeredListingId: offeredListing.id,
          proposerId,
          message: dto.message?.trim() || null,
          history: {
            create: {
              actorId: proposerId,
              fromStatus: null,
              toStatus: ExchangeProposalStatus.PENDING,
              note: dto.message?.trim() || null,
            },
          },
        },
      });

      await this.notificationsService.createWithClient(tx, {
        userId: targetListing.ownerId,
        type: NotificationType.EXCHANGE_PROPOSAL_CREATED,
        dedupeKey: `exchange:${proposal.id}:status:PENDING`,
        payload: {
          proposalId: proposal.id,
          listingId: targetListing.id,
          listingTitle: targetListing.title,
          offeredListingTitle: offeredListing.title,
        },
      });

      return proposal;
    });

    void this.dispatchExchangeEmail(
      targetListing.ownerId,
      targetListing.title,
      ExchangeProposalStatus.PENDING,
    );
    return created;
  }

  async listForUser(userId: string) {
    const proposals = await this.prisma.exchangeProposal.findMany({
      where: {
        OR: [{ proposerId: userId }, { listing: { ownerId: userId } }],
      },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            ownerId: true,
            condition: true,
            city: true,
            state: true,
          },
        },
        offeredListing: {
          select: {
            id: true,
            title: true,
            ownerId: true,
            condition: true,
            city: true,
            state: true,
          },
        },
        proposer: {
          select: {
            id: true,
            profile: { select: { name: true, city: true, state: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return proposals.map((p) => ({
      ...p,
      proposer: {
        id: p.proposer.id,
        name: p.proposer.profile?.name ?? 'Reader',
        city: p.proposer.profile?.city ?? null,
        state: p.proposer.profile?.state ?? null,
      },
    }));
  }

  async updateStatus(proposalId: string, actorId: string, dto: UpdateExchangeProposalStatusDto) {
    const proposal = await this.prisma.exchangeProposal.findUnique({
      where: { id: proposalId },
      include: {
        listing: { select: { id: true, ownerId: true, title: true } },
      },
    });

    if (!proposal) {
      throw new NotFoundException('Exchange proposal not found');
    }

    const isTargetOwner = proposal.listing.ownerId === actorId;
    const isProposer = proposal.proposerId === actorId;
    if (!isTargetOwner && !isProposer) {
      throw new ForbiddenException('You are not a participant in this exchange proposal');
    }

    if (
      proposal.status === ExchangeProposalStatus.DECLINED ||
      proposal.status === ExchangeProposalStatus.CANCELLED ||
      proposal.status === ExchangeProposalStatus.COMPLETED ||
      proposal.status === ExchangeProposalStatus.DISPUTED
    ) {
      throw new BadRequestException(`Cannot change status from ${proposal.status}`);
    }

    if (
      (dto.status === ExchangeProposalStatus.ACCEPTED ||
        dto.status === ExchangeProposalStatus.DECLINED) &&
      !isTargetOwner
    ) {
      throw new ForbiddenException('Only the target listing owner can accept or decline');
    }

    if (dto.status === ExchangeProposalStatus.CANCELLED && !isProposer) {
      throw new ForbiddenException('Only the proposer can cancel a proposal');
    }

    const recipientId = isTargetOwner ? proposal.proposerId : proposal.listing.ownerId;
    const result = await this.prisma.$transaction(async (tx) => {
      let nextStatus = dto.status;
      let proposerConfirmed = proposal.proposerConfirmed;
      let ownerConfirmed = proposal.ownerConfirmed;

      if (dto.status === ExchangeProposalStatus.COMPLETED) {
        if (proposal.status !== ExchangeProposalStatus.ACCEPTED) {
          throw new BadRequestException('Proposal must be ACCEPTED before marking COMPLETED');
        }
        if (isProposer) proposerConfirmed = true;
        if (isTargetOwner) ownerConfirmed = true;

        nextStatus =
          proposerConfirmed && ownerConfirmed
            ? ExchangeProposalStatus.COMPLETED
            : ExchangeProposalStatus.ACCEPTED;
      }

      const updated = await tx.exchangeProposal.update({
        where: { id: proposalId },
        data: {
          status: nextStatus,
          proposerConfirmed,
          ownerConfirmed,
          history: {
            create: {
              actorId,
              fromStatus: proposal.status,
              toStatus: nextStatus,
            },
          },
        },
      });

      if (
        nextStatus === ExchangeProposalStatus.ACCEPTED &&
        proposal.status === ExchangeProposalStatus.PENDING
      ) {
        await tx.listing.updateMany({
          where: { id: { in: [proposal.listingId, proposal.offeredListingId] } },
          data: { status: ListingStatus.RESERVED },
        });
      } else if (nextStatus === ExchangeProposalStatus.COMPLETED) {
        await tx.listing.updateMany({
          where: { id: { in: [proposal.listingId, proposal.offeredListingId] } },
          data: { status: ListingStatus.COMPLETED },
        });
      } else if (
        nextStatus === ExchangeProposalStatus.CANCELLED ||
        nextStatus === ExchangeProposalStatus.DECLINED
      ) {
        await tx.listing.updateMany({
          where: {
            id: { in: [proposal.listingId, proposal.offeredListingId] },
            status: ListingStatus.RESERVED,
          },
          data: { status: ListingStatus.AVAILABLE },
        });
      }

      await this.notificationsService.createWithClient(tx, {
        userId: recipientId,
        type: NotificationType.EXCHANGE_PROPOSAL_UPDATED,
        dedupeKey: `exchange:${proposal.id}:status:${nextStatus}`,
        payload: {
          proposalId: proposal.id,
          listingTitle: proposal.listing.title,
          status: nextStatus,
        },
      });

      return updated;
    });

    void this.dispatchExchangeEmail(recipientId, proposal.listing.title, result.status);
    return result;
  }

  private async dispatchExchangeEmail(
    recipientId: string,
    bookTitle: string,
    status: ExchangeProposalStatus,
  ): Promise<void> {
    if (!this.emailService || typeof this.prisma.user?.findUnique !== 'function') return;
    try {
      const recipient = await this.prisma.user.findUnique({
        where: { id: recipientId },
        select: {
          email: true,
          profile: { select: { name: true } },
          preference: { select: { emailNotifications: true } },
        },
      });
      if (!recipient?.email || recipient.preference?.emailNotifications === false) return;

      await this.emailService.sendTemplateEmail({
        to: recipient.email,
        template: 'EXCHANGE_UPDATE',
        vars: {
          name: recipient.profile?.name ?? 'Reader',
          bookTitle,
          status,
        },
      });
    } catch {
      // Email notification failure must never roll back an exchange transaction.
    }
  }
}
