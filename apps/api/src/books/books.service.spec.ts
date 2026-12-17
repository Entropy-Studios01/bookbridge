import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BooksService, normalizeAndValidateIsbn } from './books.service';

describe('BooksService & ISBN validation', () => {
  let service: BooksService;
  let prisma: {
    book: {
      findFirst: jest.Mock;
      create: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prisma = {
      book: {
        findFirst: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    service = new BooksService(prisma as unknown as PrismaService);
  });

  it('normalizes valid ISBN-13 and ISBN-10', () => {
    expect(normalizeAndValidateIsbn('978-0-262-04630-5')).toBe('9780262046305');
    expect(normalizeAndValidateIsbn('0-306-40615-2')).toBe('0306406152');
  });

  it('rejects invalid ISBN checksum', () => {
    expect(() => normalizeAndValidateIsbn('9780262046309')).toThrow(BadRequestException);
    expect(() => normalizeAndValidateIsbn('12345')).toThrow(BadRequestException);
  });

  it('returns existing book when matching ISBN already exists', async () => {
    const existingBook = { id: 'book-1', isbn: '9780262046305', title: 'CLRS' };
    prisma.book.findFirst.mockResolvedValue(existingBook);

    const result = await service.create({
      title: 'CLRS',
      author: 'Cormen',
      isbn: '978-0262046305',
      subject: 'CS',
    });

    expect(result).toEqual(existingBook);
    expect(prisma.book.create).not.toHaveBeenCalled();
  });

  it('looks up ISBN from local catalog before external sources', async () => {
    prisma.book.findFirst.mockResolvedValue({
      id: 'book-2',
      title: 'Concepts of Physics',
      author: 'H.C. Verma',
      publisher: 'Bharati Bhawan',
      edition: '2023',
      language: 'English',
      subject: 'Physics',
      publicationYear: 2023,
    });

    const result = await service.lookupByIsbn('978-81-7709-187-8');
    expect(result.source).toBe('LOCAL_CATALOG');
    expect(result.isbn).toBe('9788177091878');
    expect(result.title).toBe('Concepts of Physics');
    expect(result.bookId).toBe('book-2');
  });

  it('returns NOT_FOUND cleanly when ISBN is absent locally and Open Library returns 404', async () => {
    prisma.book.findFirst.mockResolvedValue(null);
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 404 }) as typeof fetch;

    try {
      const result = await service.lookupByIsbn('9780262046305');
      expect(result.source).toBe('NOT_FOUND');
      expect(result.isbn).toBe('9780262046305');
      expect(result.title).toBeNull();
    } finally {
      global.fetch = originalFetch;
    }
  });
});
