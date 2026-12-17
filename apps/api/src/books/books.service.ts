import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  BookResponseDto,
  CreateBookDto,
  PaginatedBooksResponseDto,
  QueryBooksDto,
} from './dto/books.dto';

export function normalizeAndValidateIsbn(raw?: string): string | null {
  if (!raw || raw.trim().length === 0) {
    return null;
  }

  const cleaned = raw.replace(/[-\s]/g, '').toUpperCase();
  if (/^\d{9}[\dX]$/.test(cleaned)) {
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += Number(cleaned[i]) * (10 - i);
    }
    const check = cleaned[9] === 'X' ? 10 : Number(cleaned[9]);
    if ((sum + check) % 11 !== 0) {
      throw new BadRequestException('Invalid ISBN-10 checksum');
    }
    return cleaned;
  }

  if (/^\d{13}$/.test(cleaned)) {
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += Number(cleaned[i]) * (i % 2 === 0 ? 1 : 3);
    }
    const expectedCheck = (10 - (sum % 10)) % 10;
    if (Number(cleaned[12]) !== expectedCheck) {
      throw new BadRequestException('Invalid ISBN-13 checksum');
    }
    return cleaned;
  }

  throw new BadRequestException('ISBN must be a valid 10-digit or 13-digit identifier');
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories() {
    return this.prisma.bookCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async findAll(query: QueryBooksDto): Promise<PaginatedBooksResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.BookWhereInput = {};

    if (query.isbn) {
      where.isbn = query.isbn.replace(/[-\s]/g, '').toUpperCase();
    }

    if (query.subject) {
      where.subject = { contains: query.subject.trim(), mode: 'insensitive' };
    }

    if (query.language) {
      where.language = { equals: query.language.trim(), mode: 'insensitive' };
    }

    if (query.q && query.q.trim().length > 0) {
      const term = query.q.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { author: { contains: term, mode: 'insensitive' } },
        { publisher: { contains: term, mode: 'insensitive' } },
        { isbn: { contains: term.replace(/[-\s]/g, ''), mode: 'insensitive' } },
        { subject: { contains: term, mode: 'insensitive' } },
        { courseOrExam: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.book.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.book.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<BookResponseDto> {
    const book = await this.prisma.book.findUnique({
      where: { id },
    });

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    return book;
  }

  async create(dto: CreateBookDto): Promise<BookResponseDto> {
    const normalizedIsbn = normalizeAndValidateIsbn(dto.isbn);

    if (normalizedIsbn) {
      const existing = await this.prisma.book.findFirst({
        where: { isbn: normalizedIsbn },
      });
      if (existing) {
        return existing;
      }
    }

    return this.prisma.book.create({
      data: {
        title: dto.title.trim(),
        author: dto.author.trim(),
        publisher: dto.publisher?.trim() || null,
        isbn: normalizedIsbn,
        edition: dto.edition?.trim() || null,
        language: dto.language?.trim() || 'English',
        subject: dto.subject.trim(),
        courseOrExam: dto.courseOrExam?.trim() || null,
        publicationYear: dto.publicationYear ?? null,
        metadataSource: 'manual',
      },
    });
  }
}
