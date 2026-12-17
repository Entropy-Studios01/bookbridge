import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  it('excludes email, phone, postalCode, and passwordHash from public profile', async () => {
    const prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'u-1',
          name: 'Priya Verma',
          avatarUrl: null,
          city: 'Jaipur',
          state: 'Rajasthan',
          emailVerifiedAt: new Date(),
          createdAt: new Date('2026-01-01T00:00:00Z'),
        }),
      },
    } as unknown as PrismaService;

    const service = new UsersService(prisma);
    const profile = await service.getPublicProfile('u-1');

    expect(profile).toEqual({
      id: 'u-1',
      name: 'Priya Verma',
      avatarUrl: null,
      city: 'Jaipur',
      state: 'Rajasthan',
      emailVerified: true,
      memberSince: new Date('2026-01-01T00:00:00Z'),
    });
    expect((profile as unknown as Record<string, unknown>).email).toBeUndefined();
    expect((profile as unknown as Record<string, unknown>).phone).toBeUndefined();
    expect((profile as unknown as Record<string, unknown>).postalCode).toBeUndefined();
  });
});
