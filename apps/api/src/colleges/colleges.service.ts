import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CollegeResponseDto,
  CreateCollegeDto,
  PaginatedCollegesResponseDto,
  QueryCollegesDto,
} from './dto/colleges.dto';

@Injectable()
export class CollegesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Search and paginate colleges/universities across name, shortName, city, state, and domain.
   */
  async findAll(query: QueryCollegesDto): Promise<PaginatedCollegesResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.CollegeWhereInput = {};

    if (query.city && query.city.trim().length > 0) {
      where.city = { contains: query.city.trim(), mode: 'insensitive' };
    }

    if (query.state && query.state.trim().length > 0) {
      where.state = { contains: query.state.trim(), mode: 'insensitive' };
    }

    if (query.q && query.q.trim().length > 0) {
      const term = query.q.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { shortName: { contains: term, mode: 'insensitive' } },
        { city: { contains: term, mode: 'insensitive' } },
        { state: { contains: term, mode: 'insensitive' } },
        { domain: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.college.findMany({
        where,
        orderBy: [{ name: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.college.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  /**
   * Retrieve a single college by ID.
   */
  async findOne(id: string): Promise<CollegeResponseDto> {
    const college = await this.prisma.college.findUnique({
      where: { id },
    });

    if (!college) {
      throw new NotFoundException('College not found');
    }

    return college;
  }

  /**
   * Create a college entry after rejecting duplicate name or domain.
   */
  async create(dto: CreateCollegeDto): Promise<CollegeResponseDto> {
    const name = dto.name.trim();
    const shortName = dto.shortName?.trim() || null;
    const city = dto.city.trim();
    const state = dto.state.trim();
    const domain = dto.domain?.trim().toLowerCase() || null;

    const duplicateChecks: Prisma.CollegeWhereInput[] = [
      { name: { equals: name, mode: 'insensitive' } },
    ];
    if (domain) {
      duplicateChecks.push({ domain: { equals: domain, mode: 'insensitive' } });
    }

    const existing = await this.prisma.college.findFirst({
      where: { OR: duplicateChecks },
      select: { id: true, name: true, domain: true },
    });

    if (existing) {
      if (existing.name.toLowerCase() === name.toLowerCase()) {
        throw new ConflictException('A college with this name already exists');
      }
      throw new ConflictException('A college with this domain already exists');
    }

    try {
      return await this.prisma.college.create({
        data: {
          name,
          shortName,
          city,
          state,
          domain,
          verified: dto.verified ?? true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A college with this name or domain already exists');
      }
      throw error;
    }
  }
}
