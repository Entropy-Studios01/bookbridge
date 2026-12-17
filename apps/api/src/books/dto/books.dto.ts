import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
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

export class CreateBookDto {
  @ApiProperty({ example: 'Introduction to Algorithms' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  title!: string;

  @ApiProperty({ example: 'Thomas H. Cormen' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  author!: string;

  @ApiPropertyOptional({ example: 'MIT Press' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  publisher?: string;

  @ApiPropertyOptional({ example: '9780262046305' })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9Xx-\s]{10,17}$/, { message: 'ISBN must be a valid ISBN-10 or ISBN-13 format' })
  isbn?: string;

  @ApiPropertyOptional({ example: '4th Edition' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  edition?: string;

  @ApiPropertyOptional({ example: 'English', default: 'English' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  language?: string;

  @ApiProperty({ example: 'Computer Science' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  subject!: string;

  @ApiPropertyOptional({ example: 'B.Tech CSE' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  courseOrExam?: string;

  @ApiPropertyOptional({ example: 2022 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1800)
  @Max(2100)
  publicationYear?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;
}

export class UpdateBookDto extends PartialType(CreateBookDto) {}

export class QueryBooksDto {
  @ApiPropertyOptional({ description: 'Search by title, author, publisher, ISBN, or subject' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  isbn?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  subject?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  language?: string;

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

export class BookResponseDto {
  @ApiProperty()
  id!: string;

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

  @ApiPropertyOptional({ nullable: true })
  publicationYear!: number | null;

  @ApiProperty()
  metadataSource!: string;

  @ApiProperty()
  createdAt!: Date;
}

export class PaginatedBooksResponseDto {
  @ApiProperty({ type: [BookResponseDto] })
  items!: BookResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}

export class IsbnLookupResponseDto {
  @ApiProperty()
  isbn!: string;

  @ApiProperty({ enum: ['LOCAL_CATALOG', 'OPEN_LIBRARY', 'NOT_FOUND'] })
  source!: 'LOCAL_CATALOG' | 'OPEN_LIBRARY' | 'NOT_FOUND';

  @ApiPropertyOptional({ nullable: true })
  title!: string | null;

  @ApiPropertyOptional({ nullable: true })
  author!: string | null;

  @ApiPropertyOptional({ nullable: true })
  publisher!: string | null;

  @ApiPropertyOptional({ nullable: true })
  edition!: string | null;

  @ApiPropertyOptional({ nullable: true })
  language!: string | null;

  @ApiPropertyOptional({ nullable: true })
  subject!: string | null;

  @ApiPropertyOptional({ nullable: true })
  publicationYear!: number | null;

  @ApiPropertyOptional({ nullable: true })
  bookId!: string | null;
}
