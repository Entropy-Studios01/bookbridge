import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  BookResponseDto,
  CreateBookDto,
  IsbnLookupResponseDto,
  PaginatedBooksResponseDto,
  QueryBooksDto,
  UpdateBookDto,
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

  async lookupByIsbn(rawIsbn: string): Promise<IsbnLookupResponseDto> {
    const normalized = normalizeAndValidateIsbn(rawIsbn);
    if (!normalized) {
      throw new BadRequestException('ISBN is required');
    }

    const existing = await this.prisma.book.findFirst({
      where: { isbn: normalized },
    });

    if (existing) {
      return {
        isbn: normalized,
        source: 'LOCAL_CATALOG',
        title: existing.title,
        author: existing.author,
        publisher: existing.publisher,
        edition: existing.edition,
        language: existing.language,
        subject: existing.subject,
        publicationYear: existing.publicationYear,
        bookId: existing.id,
      };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(`https://openlibrary.org/isbn/${normalized}.json`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }).finally(() => clearTimeout(timeout));

      if (res.ok) {
        const data = (await res.json()) as {
          title?: string;
          publishers?: string[];
          publish_date?: string;
          subjects?: string[];
          authors?: Array<{ key?: string }>;
          edition_name?: string;
        };

        let authorName: string | null = null;
        const authorKey = data.authors?.[0]?.key;
        if (authorKey && /^\/authors\/[A-Za-z0-9]+$/.test(authorKey)) {
          const authCtrl = new AbortController();
          const authTimer = setTimeout(() => authCtrl.abort(), 2000);
          const authorRes = await fetch(`https://openlibrary.org${authorKey}.json`, {
            signal: authCtrl.signal,
            headers: { Accept: 'application/json' },
          })
            .finally(() => clearTimeout(authTimer))
            .catch(() => null);
          if (authorRes?.ok) {
            const authorJson = (await authorRes.json().catch(() => null)) as {
              name?: string;
            } | null;
            authorName = authorJson?.name?.trim() || null;
          }
        }

        const yearMatch = data.publish_date?.match(/\b(18|19|20)\d{2}\b/);
        return {
          isbn: normalized,
          source: 'OPEN_LIBRARY',
          title: data.title?.trim() || null,
          author: authorName,
          publisher: data.publishers?.[0]?.trim() || null,
          edition: data.edition_name?.trim() || null,
          language: null,
          subject: data.subjects?.[0]?.trim() || null,
          publicationYear: yearMatch ? Number(yearMatch[0]) : null,
          bookId: null,
        };
      }
    } catch {
      // External Open Library lookup is optional; fail gracefully with NOT_FOUND.
    }

    return {
      isbn: normalized,
      source: 'NOT_FOUND',
      title: null,
      author: null,
      publisher: null,
      edition: null,
      language: null,
      subject: null,
      publicationYear: null,
      bookId: null,
    };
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
        categoryId: dto.categoryId ?? null,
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

  async update(id: string, dto: UpdateBookDto): Promise<BookResponseDto> {
    const existing = await this.prisma.book.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Book not found');
    }

    const normalizedIsbn = dto.isbn !== undefined ? normalizeAndValidateIsbn(dto.isbn) : undefined;

    return this.prisma.book.update({
      where: { id },
      data: {
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.author !== undefined ? { author: dto.author.trim() } : {}),
        ...(dto.publisher !== undefined ? { publisher: dto.publisher.trim() || null } : {}),
        ...(normalizedIsbn !== undefined ? { isbn: normalizedIsbn } : {}),
        ...(dto.edition !== undefined ? { edition: dto.edition.trim() || null } : {}),
        ...(dto.language !== undefined ? { language: dto.language.trim() } : {}),
        ...(dto.subject !== undefined ? { subject: dto.subject.trim() } : {}),
        ...(dto.courseOrExam !== undefined
          ? { courseOrExam: dto.courseOrExam.trim() || null }
          : {}),
        ...(dto.publicationYear !== undefined ? { publicationYear: dto.publicationYear } : {}),
      },
    });
  }
}
