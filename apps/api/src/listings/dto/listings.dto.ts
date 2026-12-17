import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BookCondition, ListingStatus, ListingType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export enum ListingSortOrder {
  NEWEST = 'newest',
  PRICE_ASC = 'price_asc',
  PRICE_DESC = 'price_desc',
}

export class CreateListingDto {
  @ApiPropertyOptional({ description: 'Optional linked book catalog ID' })
  @IsOptional()
  @IsUUID()
  bookId?: string;

  @ApiPropertyOptional({ description: 'Optional college/campus ID' })
  @IsOptional()
  @IsUUID()
  collegeId?: string;

  @ApiProperty({ enum: ListingType, example: ListingType.SALE })
  @IsEnum(ListingType)
  listingType!: ListingType;

  @ApiProperty({ example: 'HC Verma Concepts of Physics Vol 1 & 2' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  title!: string;

  @ApiProperty({ example: 'H.C. Verma' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  author!: string;

  @ApiPropertyOptional({ example: 'Bharati Bhawan' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  publisher?: string;

  @ApiPropertyOptional({ example: '9788177091878' })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9Xx-\s]{10,17}$/, { message: 'ISBN must be a valid ISBN-10 or ISBN-13 format' })
  isbn?: string;

  @ApiPropertyOptional({ example: '2023 Edition' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  edition?: string;

  @ApiPropertyOptional({ example: 'English', default: 'English' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  language?: string;

  @ApiProperty({ example: 'Physics' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  subject!: string;

  @ApiPropertyOptional({ example: 'JEE / Class 11-12' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  courseOrExam?: string;

  @ApiProperty({ example: 'Clean pages, minimal pencil marks in chapter 1.' })
  @IsString()
  @MinLength(10)
  @MaxLength(4000)
  description!: string;

  @ApiProperty({ enum: BookCondition, example: BookCondition.VERY_GOOD })
  @IsEnum(BookCondition)
  condition!: BookCondition;

  @ApiPropertyOptional({
    example: 450,
    description: 'Price in INR (required for SALE, null otherwise)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000000)
  priceInr?: number | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  negotiable?: boolean;

  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  quantity?: number;

  @ApiProperty({ example: 'Pune' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city!: string;

  @ApiProperty({ example: 'Maharashtra' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  state!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  pickupAvailable?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  shippingAvailable?: boolean;

  @ApiPropertyOptional({ example: 'Looking for Organic Chemistry by Morrison & Boyd' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  wantedExchangeNotes?: string;
}

export class UpdateListingDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  author?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  publisher?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  edition?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  language?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  subject?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  courseOrExam?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(4000)
  description?: string;

  @ApiPropertyOptional({ enum: BookCondition })
  @IsOptional()
  @IsEnum(BookCondition)
  condition?: BookCondition;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000000)
  priceInr?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  negotiable?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  quantity?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pickupAvailable?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  shippingAvailable?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  wantedExchangeNotes?: string;

  @ApiPropertyOptional({
    enum: [ListingStatus.AVAILABLE, ListingStatus.RESERVED, ListingStatus.COMPLETED],
  })
  @IsOptional()
  @IsEnum(ListingStatus)
  status?: ListingStatus;
}

export class QueryListingsDto {
  @ApiPropertyOptional({
    description: 'Search by title, author, ISBN, publisher, subject, or course',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  q?: string;

  @ApiPropertyOptional({ enum: ListingType })
  @IsOptional()
  @IsEnum(ListingType)
  listingType?: ListingType;

  @ApiPropertyOptional({ enum: BookCondition })
  @IsOptional()
  @IsEnum(BookCondition)
  condition?: BookCondition;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  language?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  subject?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  courseOrExam?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  collegeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ enum: ListingSortOrder, default: ListingSortOrder.NEWEST })
  @IsOptional()
  @IsEnum(ListingSortOrder)
  sort: ListingSortOrder = ListingSortOrder.NEWEST;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  pickupOnly?: boolean;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}

export class ListingImageResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  imageUrl!: string;

  @ApiProperty()
  sortOrder!: number;
}

export class ListingOwnerPublicDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ nullable: true })
  avatarUrl!: string | null;

  @ApiPropertyOptional({ nullable: true })
  city!: string | null;

  @ApiPropertyOptional({ nullable: true })
  state!: string | null;

  @ApiProperty()
  emailVerified!: boolean;
}

export class ListingResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: ListingType })
  listingType!: ListingType;

  @ApiProperty({ enum: ListingStatus })
  status!: ListingStatus;

  @ApiPropertyOptional({ nullable: true })
  bookId!: string | null;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  author!: string;

  @ApiPropertyOptional({ nullable: true })
  publisher!: string | null;

  @ApiPropertyOptional({ nullable: true })
  isbn!: string | null;

  @ApiPropertyOptional({ nullable: true })
  edition!: string | null;

  @ApiProperty()
  language!: string;

  @ApiProperty()
  subject!: string;

  @ApiPropertyOptional({ nullable: true })
  courseOrExam!: string | null;

  @ApiProperty()
  description!: string;

  @ApiProperty({ enum: BookCondition })
  condition!: BookCondition;

  @ApiPropertyOptional({ nullable: true })
  priceInr!: number | null;

  @ApiProperty()
  negotiable!: boolean;

  @ApiProperty()
  quantity!: number;

  @ApiProperty()
  city!: string;

  @ApiProperty()
  state!: string;

  @ApiProperty()
  pickupAvailable!: boolean;

  @ApiProperty()
  shippingAvailable!: boolean;

  @ApiPropertyOptional({ nullable: true })
  wantedExchangeNotes!: string | null;

  @ApiProperty({ type: [ListingImageResponseDto] })
  images!: ListingImageResponseDto[];

  @ApiProperty({ type: ListingOwnerPublicDto })
  owner!: ListingOwnerPublicDto;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class PaginatedListingsResponseDto {
  @ApiProperty({ type: [ListingResponseDto] })
  items!: ListingResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}

export class SuggestListingMetadataDto {
  @ApiProperty({ example: 'Introduction to Algorithms (CLRS 4th Ed)' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({ example: 'Thomas H. Cormen' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  author?: string;

  @ApiPropertyOptional({ enum: BookCondition })
  @IsOptional()
  @IsEnum(BookCondition)
  condition?: BookCondition;

  @ApiPropertyOptional({ example: '9780262046305' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  isbn?: string;
}

export class SuggestedPriceRangeDto {
  @ApiProperty()
  min!: number;

  @ApiProperty()
  median!: number;

  @ApiProperty()
  max!: number;

  @ApiProperty()
  sampleSize!: number;
}

export class MetadataSuggestionResponseDto {
  @ApiPropertyOptional({ nullable: true })
  suggestedSubject!: string | null;

  @ApiPropertyOptional({ nullable: true })
  suggestedCourseOrExam!: string | null;

  @ApiPropertyOptional({ type: SuggestedPriceRangeDto, nullable: true })
  suggestedPriceRangeInr!: SuggestedPriceRangeDto | null;

  @ApiProperty({ type: [String] })
  conditionChecklist!: string[];
}
