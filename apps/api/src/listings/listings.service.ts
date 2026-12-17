import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ListingStatus, ListingType, Prisma, UserRole } from '@prisma/client';
import { normalizeAndValidateIsbn } from '../books/books.service';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { STORAGE_ADAPTER, StorageAdapter } from '../common/storage/storage.adapter';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateListingDto,
  ListingImageResponseDto,
  ListingResponseDto,
  ListingSortOrder,
  PaginatedListingsResponseDto,
  QueryListingsDto,
  UpdateListingDto,
} from './dto/listings.dto';

const MAX_IMAGES_PER_LISTING = 6;

const LISTING_INCLUDE = {
  images: {
    orderBy: { sortOrder: 'asc' as const },
    select: { id: true, imageUrl: true, sortOrder: true },
  },
  owner: {
    select: {
      id: true,
      emailVerifiedAt: true,
      profile: {
        select: {
          name: true,
          avatarUrl: true,
          city: true,
          state: true,
        },
      },
    },
  },
} satisfies Prisma.ListingInclude;

type ListingWithRelations = Prisma.ListingGetPayload<{ include: typeof LISTING_INCLUDE }>;

@Injectable()
export class ListingsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_ADAPTER) private readonly storageAdapter: StorageAdapter,
  ) {}

  async discover(query: QueryListingsDto): Promise<PaginatedListingsResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException('minPrice cannot exceed maxPrice');
    }

    const where: Prisma.ListingWhereInput = {
      deletedAt: null,
      status: ListingStatus.AVAILABLE,
    };

    if (query.listingType) {
      where.listingType = query.listingType;
    }

    if (query.condition) {
      where.condition = query.condition;
    }

    if (query.language) {
      where.language = { equals: query.language.trim(), mode: 'insensitive' };
    }

    if (query.subject) {
      where.subject = { contains: query.subject.trim(), mode: 'insensitive' };
    }

    if (query.courseOrExam) {
      where.courseOrExam = { contains: query.courseOrExam.trim(), mode: 'insensitive' };
    }

    if (query.city) {
      where.city = { contains: query.city.trim(), mode: 'insensitive' };
    }

    if (query.state) {
      where.state = { contains: query.state.trim(), mode: 'insensitive' };
    }

    if (query.pickupOnly) {
      where.pickupAvailable = true;
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.priceInr = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }

    if (query.q && query.q.trim().length > 0) {
      const term = query.q.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { author: { contains: term, mode: 'insensitive' } },
        { publisher: { contains: term, mode: 'insensitive' } },
        { isbn: { contains: term.replace(/[-\s]/g, ''), mode: 'insensitive' } },
        { edition: { contains: term, mode: 'insensitive' } },
        { subject: { contains: term, mode: 'insensitive' } },
        { courseOrExam: { contains: term, mode: 'insensitive' } },
      ];
    }

    const orderBy: Prisma.ListingOrderByWithRelationInput =
      query.sort === ListingSortOrder.PRICE_ASC
        ? { priceInr: 'asc' }
        : query.sort === ListingSortOrder.PRICE_DESC
          ? { priceInr: 'desc' }
          : { createdAt: 'desc' };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.listing.findMany({
        where,
        include: LISTING_INCLUDE,
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.listing.count({ where }),
    ]);

    return {
      items: rows.map((row) => this.toResponseDto(row)),
      total,
      page,
      limit,
    };
  }

  async findOne(id: string, viewerUserId?: string): Promise<ListingResponseDto> {
    const listing = await this.prisma.listing.findFirst({
      where: {
        id,
        deletedAt: null,
        status: { not: ListingStatus.REMOVED },
      },
      include: LISTING_INCLUDE,
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    await this.prisma.listingView
      .create({
        data: {
          listingId: listing.id,
          viewerUserId: viewerUserId ?? null,
        },
      })
      .catch(() => undefined);

    return this.toResponseDto(listing);
  }

  async findMyListings(userId: string): Promise<ListingResponseDto[]> {
    const rows = await this.prisma.listing.findMany({
      where: {
        ownerId: userId,
        deletedAt: null,
      },
      include: LISTING_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => this.toResponseDto(row));
  }

  async create(userId: string, dto: CreateListingDto): Promise<ListingResponseDto> {
    const normalizedIsbn = normalizeAndValidateIsbn(dto.isbn);
    const { priceInr, negotiable } = this.validatePricingForType(
      dto.listingType,
      dto.priceInr,
      dto.negotiable ?? false,
    );

    if (dto.bookId) {
      const bookExists = await this.prisma.book.findUnique({
        where: { id: dto.bookId },
        select: { id: true },
      });
      if (!bookExists) {
        throw new BadRequestException('Referenced bookId does not exist');
      }
    }

    const created = await this.prisma.listing.create({
      data: {
        ownerId: userId,
        bookId: dto.bookId ?? null,
        listingType: dto.listingType,
        title: dto.title.trim(),
        author: dto.author.trim(),
        publisher: dto.publisher?.trim() || null,
        isbn: normalizedIsbn,
        edition: dto.edition?.trim() || null,
        language: dto.language?.trim() || 'English',
        subject: dto.subject.trim(),
        courseOrExam: dto.courseOrExam?.trim() || null,
        description: dto.description.trim(),
        condition: dto.condition,
        priceInr,
        negotiable,
        quantity: dto.quantity ?? 1,
        city: dto.city.trim(),
        state: dto.state.trim(),
        pickupAvailable: dto.pickupAvailable ?? true,
        shippingAvailable: dto.shippingAvailable ?? false,
        wantedExchangeNotes:
          dto.listingType === ListingType.EXCHANGE ? dto.wantedExchangeNotes?.trim() || null : null,
      },
      include: LISTING_INCLUDE,
    });

    return this.toResponseDto(created);
  }

  async update(
    listingId: string,
    actor: AuthenticatedUser,
    dto: UpdateListingDto,
  ): Promise<ListingResponseDto> {
    const existing = await this.prisma.listing.findFirst({
      where: { id: listingId, deletedAt: null },
    });

    if (!existing) {
      throw new NotFoundException('Listing not found');
    }

    this.assertOwnerOrAdmin(existing.ownerId, actor);

    if (dto.status === ListingStatus.REMOVED) {
      throw new BadRequestException('Use DELETE /listings/:id to remove a listing');
    }

    const nextPrice = dto.priceInr !== undefined ? dto.priceInr : existing.priceInr;
    const nextNegotiable = dto.negotiable !== undefined ? dto.negotiable : existing.negotiable;
    const { priceInr, negotiable } = this.validatePricingForType(
      existing.listingType,
      nextPrice,
      nextNegotiable,
    );

    const updated = await this.prisma.listing.update({
      where: { id: listingId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.author !== undefined ? { author: dto.author.trim() } : {}),
        ...(dto.publisher !== undefined ? { publisher: dto.publisher.trim() || null } : {}),
        ...(dto.edition !== undefined ? { edition: dto.edition.trim() || null } : {}),
        ...(dto.language !== undefined ? { language: dto.language.trim() } : {}),
        ...(dto.subject !== undefined ? { subject: dto.subject.trim() } : {}),
        ...(dto.courseOrExam !== undefined
          ? { courseOrExam: dto.courseOrExam.trim() || null }
          : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        ...(dto.condition !== undefined ? { condition: dto.condition } : {}),
        priceInr,
        negotiable,
        ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
        ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
        ...(dto.state !== undefined ? { state: dto.state.trim() } : {}),
        ...(dto.pickupAvailable !== undefined ? { pickupAvailable: dto.pickupAvailable } : {}),
        ...(dto.shippingAvailable !== undefined
          ? { shippingAvailable: dto.shippingAvailable }
          : {}),
        ...(dto.wantedExchangeNotes !== undefined && existing.listingType === ListingType.EXCHANGE
          ? { wantedExchangeNotes: dto.wantedExchangeNotes.trim() || null }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
      include: LISTING_INCLUDE,
    });

    return this.toResponseDto(updated);
  }

  async remove(listingId: string, actor: AuthenticatedUser): Promise<{ message: string }> {
    const existing = await this.prisma.listing.findFirst({
      where: { id: listingId, deletedAt: null },
      select: { id: true, ownerId: true },
    });

    if (!existing) {
      throw new NotFoundException('Listing not found');
    }

    this.assertOwnerOrAdmin(existing.ownerId, actor);

    await this.prisma.listing.update({
      where: { id: listingId },
      data: {
        status: ListingStatus.REMOVED,
        deletedAt: new Date(),
      },
    });

    return { message: 'Listing deleted successfully' };
  }

  async addImage(
    listingId: string,
    actor: AuthenticatedUser,
    file: Express.Multer.File | undefined,
  ): Promise<ListingImageResponseDto> {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    const existing = await this.prisma.listing.findFirst({
      where: { id: listingId, deletedAt: null },
      include: { images: { select: { id: true, sortOrder: true } } },
    });

    if (!existing) {
      throw new NotFoundException('Listing not found');
    }

    this.assertOwnerOrAdmin(existing.ownerId, actor);

    if (existing.images.length >= MAX_IMAGES_PER_LISTING) {
      throw new BadRequestException(`Maximum ${MAX_IMAGES_PER_LISTING} images allowed per listing`);
    }

    const stored = await this.storageAdapter.saveImage({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      folder: 'listings',
    });

    const nextSortOrder =
      existing.images.length === 0
        ? 0
        : Math.max(...existing.images.map((img) => img.sortOrder)) + 1;

    try {
      return await this.prisma.listingImage.create({
        data: {
          listingId,
          imageUrl: stored.publicUrl,
          storageKey: stored.storageKey,
          mimeType: stored.mimeType,
          sizeBytes: stored.sizeBytes,
          sortOrder: nextSortOrder,
        },
        select: {
          id: true,
          imageUrl: true,
          sortOrder: true,
        },
      });
    } catch (error) {
      await this.storageAdapter.deleteFile(stored.storageKey);
      throw error;
    }
  }

  async removeImage(
    listingId: string,
    imageId: string,
    actor: AuthenticatedUser,
  ): Promise<{ message: string }> {
    const image = await this.prisma.listingImage.findFirst({
      where: { id: imageId, listingId },
      include: { listing: { select: { ownerId: true, deletedAt: true } } },
    });

    if (!image || image.listing.deletedAt !== null) {
      throw new NotFoundException('Listing image not found');
    }

    this.assertOwnerOrAdmin(image.listing.ownerId, actor);

    await this.prisma.listingImage.delete({ where: { id: imageId } });
    await this.storageAdapter.deleteFile(image.storageKey);

    return { message: 'Listing image removed successfully' };
  }

  private validatePricingForType(
    listingType: ListingType,
    priceInr: number | null | undefined,
    negotiable: boolean,
  ): { priceInr: number | null; negotiable: boolean } {
    if (listingType === ListingType.SALE) {
      if (priceInr === null || priceInr === undefined || priceInr < 0) {
        throw new BadRequestException('SALE listings must specify a valid non-negative priceInr');
      }
      return { priceInr, negotiable };
    }

    if (priceInr !== null && priceInr !== undefined) {
      throw new BadRequestException(`${listingType} listings must not have a priceInr`);
    }

    return { priceInr: null, negotiable: false };
  }

  private assertOwnerOrAdmin(ownerId: string, actor: AuthenticatedUser): void {
    const isAdmin =
      actor.roles.includes(UserRole.ADMIN) || actor.roles.includes(UserRole.SUPER_ADMIN);
    if (ownerId !== actor.id && !isAdmin) {
      throw new ForbiddenException('You do not have permission to modify this listing');
    }
  }

  private toResponseDto(row: ListingWithRelations): ListingResponseDto {
    return {
      id: row.id,
      listingType: row.listingType,
      status: row.status,
      bookId: row.bookId,
      title: row.title,
      author: row.author,
      publisher: row.publisher,
      isbn: row.isbn,
      edition: row.edition,
      language: row.language,
      subject: row.subject,
      courseOrExam: row.courseOrExam,
      description: row.description,
      condition: row.condition,
      priceInr: row.priceInr,
      negotiable: row.negotiable,
      quantity: row.quantity,
      city: row.city,
      state: row.state,
      pickupAvailable: row.pickupAvailable,
      shippingAvailable: row.shippingAvailable,
      wantedExchangeNotes: row.wantedExchangeNotes,
      images: row.images,
      owner: {
        id: row.owner.id,
        name: row.owner.profile?.name ?? 'Reader',
        avatarUrl: row.owner.profile?.avatarUrl ?? null,
        city: row.owner.profile?.city ?? null,
        state: row.owner.profile?.state ?? null,
        emailVerified: Boolean(row.owner.emailVerifiedAt),
      },
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
