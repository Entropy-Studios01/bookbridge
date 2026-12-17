import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  it('excludes email, phone, addresses, and passwordHash from public profile', async () => {
    const prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'u-1',
          emailVerifiedAt: new Date(),
          createdAt: new Date('2026-01-01T00:00:00Z'),
          profile: {
            name: 'Priya Verma',
            bio: 'Physics reader',
            avatarUrl: null,
            city: 'Jaipur',
            state: 'Rajasthan',
          },
        }),
      },
    } as unknown as PrismaService;

    const service = new UsersService(prisma);
    const profile = await service.getPublicProfile('u-1');

    expect(profile).toEqual({
      id: 'u-1',
      name: 'Priya Verma',
      bio: 'Physics reader',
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
