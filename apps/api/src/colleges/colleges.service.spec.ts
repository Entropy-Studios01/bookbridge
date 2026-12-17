import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CollegesService } from './colleges.service';

describe('CollegesService', () => {
  let service: CollegesService;
  let prisma: {
    college: {
      findMany: jest.Mock;
      count: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prisma = {
      college: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    };
    service = new CollegesService(prisma as unknown as PrismaService);
  });

  describe('findAll', () => {
    it('returns paginated colleges filtered by search term, city, and state', async () => {
      const items = [
        {
          id: 'college-1',
          name: 'Indian Institute of Technology Bombay',
          shortName: 'IIT Bombay',
          city: 'Mumbai',
          state: 'Maharashtra',
          domain: 'iitb.ac.in',
          verified: true,
        },
      ];
      prisma.college.findMany.mockResolvedValue(items);
      prisma.college.count.mockResolvedValue(1);

      const result = await service.findAll({
        q: 'IIT',
        city: 'Mumbai',
        state: 'Maharashtra',
        page: 2,
        limit: 10,
      });

      expect(result).toEqual({
        items,
        total: 1,
        page: 2,
        limit: 10,
      });
      expect(prisma.college.findMany).toHaveBeenCalledWith({
        where: {
          city: { contains: 'Mumbai', mode: 'insensitive' },
          state: { contains: 'Maharashtra', mode: 'insensitive' },
          OR: [
            { name: { contains: 'IIT', mode: 'insensitive' } },
            { shortName: { contains: 'IIT', mode: 'insensitive' } },
            { city: { contains: 'IIT', mode: 'insensitive' } },
            { state: { contains: 'IIT', mode: 'insensitive' } },
            { domain: { contains: 'IIT', mode: 'insensitive' } },
          ],
        },
        orderBy: [{ name: 'asc' }],
        skip: 10,
        take: 10,
      });
    });
  });

  describe('findOne', () => {
    it('returns college when found', async () => {
      const college = { id: 'college-1', name: 'IIT Bombay' };
      prisma.college.findUnique.mockResolvedValue(college);

      await expect(service.findOne('college-1')).resolves.toEqual(college);
    });

    it('throws NotFoundException when college does not exist', async () => {
      prisma.college.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates a college when name and domain are unique', async () => {
      prisma.college.findFirst.mockResolvedValue(null);
      const created = {
        id: 'college-1',
        name: 'IIT Bombay',
        shortName: 'IITB',
        city: 'Mumbai',
        state: 'Maharashtra',
        domain: 'iitb.ac.in',
        verified: true,
      };
      prisma.college.create.mockResolvedValue(created);

      const result = await service.create({
        name: '  IIT Bombay ',
        shortName: 'IITB',
        city: 'Mumbai',
        state: 'Maharashtra',
        domain: 'IITB.AC.IN',
      });

      expect(result).toEqual(created);
      expect(prisma.college.create).toHaveBeenCalledWith({
        data: {
          name: 'IIT Bombay',
          shortName: 'IITB',
          city: 'Mumbai',
          state: 'Maharashtra',
          domain: 'iitb.ac.in',
          verified: true,
        },
      });
    });

    it('throws ConflictException when college name already exists', async () => {
      prisma.college.findFirst.mockResolvedValue({
        id: 'college-1',
        name: 'IIT Bombay',
        domain: 'iitb.ac.in',
      });

      await expect(
        service.create({
          name: 'iit bombay',
          city: 'Mumbai',
          state: 'Maharashtra',
        }),
      ).rejects.toThrow(ConflictException);
      expect(prisma.college.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException when college domain already exists', async () => {
      prisma.college.findFirst.mockResolvedValue({
        id: 'college-1',
        name: 'Indian Institute of Technology Bombay',
        domain: 'iitb.ac.in',
      });

      await expect(
        service.create({
          name: 'IITB Campus',
          city: 'Mumbai',
          state: 'Maharashtra',
          domain: 'iitb.ac.in',
        }),
      ).rejects.toThrow(ConflictException);
      expect(prisma.college.create).not.toHaveBeenCalled();
    });
  });
});
