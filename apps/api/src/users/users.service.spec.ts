import { BadRequestException } from '@nestjs/common';
import { StorageAdapter } from '../common/storage/storage.adapter';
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

  it('updates profile fields and uploads avatar cleanly while removing old local avatar', async () => {
    const tx = {
      userProfile: { upsert: jest.fn().mockResolvedValue({}) },
      userPreference: { upsert: jest.fn().mockResolvedValue({}) },
    };
    const prisma = {
      user: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce({ id: 'u-1' })
          .mockResolvedValueOnce({
            id: 'u-1',
            email: 'priya@example.com',
            phone: null,
            roles: ['BUYER'],
            emailVerifiedAt: null,
            phoneVerifiedAt: null,
            createdAt: new Date('2026-01-01T00:00:00Z'),
            profile: {
              name: 'Priya Updated',
              bio: 'GATE prep',
              avatarUrl: null,
              city: 'Pune',
              state: 'Maharashtra',
            },
            preference: {
              preferredLanguage: 'hi',
              interests: ['Physics'],
            },
          })
          .mockResolvedValueOnce({
            id: 'u-1',
            profile: { avatarUrl: '/uploads/avatars/old.png' },
          })
          .mockResolvedValueOnce({
            id: 'u-1',
            email: 'priya@example.com',
            phone: null,
            roles: ['BUYER'],
            emailVerifiedAt: null,
            phoneVerifiedAt: null,
            createdAt: new Date('2026-01-01T00:00:00Z'),
            profile: {
              name: 'Priya Updated',
              bio: 'GATE prep',
              avatarUrl: '/uploads/avatars/new.png',
              city: 'Pune',
              state: 'Maharashtra',
            },
            preference: {
              preferredLanguage: 'hi',
              interests: ['Physics'],
            },
          }),
      },
      userProfile: { upsert: jest.fn().mockResolvedValue({}) },
      $transaction: jest.fn(async (cb: (client: typeof tx) => unknown) => cb(tx)),
    } as unknown as PrismaService;

    const storageAdapter: jest.Mocked<StorageAdapter> = {
      saveImage: jest.fn().mockResolvedValue({
        storageKey: 'avatars/new.png',
        publicUrl: '/uploads/avatars/new.png',
        mimeType: 'image/png',
        sizeBytes: 256,
      }),
      deleteFile: jest.fn().mockResolvedValue(undefined),
    };

    const service = new UsersService(prisma, storageAdapter);
    const updated = await service.updateMyProfile('u-1', {
      name: 'Priya Updated',
      city: 'Pune',
      state: 'Maharashtra',
      preferredLanguage: 'hi',
      interests: ['Physics'],
    });
    expect(updated.name).toBe('Priya Updated');
    expect(updated.city).toBe('Pune');

    await expect(service.uploadMyAvatar('u-1', undefined)).rejects.toThrow(BadRequestException);

    const file = {
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
      originalname: 'avatar.png',
      mimetype: 'image/png',
    } as Express.Multer.File;
    const withAvatar = await service.uploadMyAvatar('u-1', file);
    expect(withAvatar.avatarUrl).toBe('/uploads/avatars/new.png');
    expect(storageAdapter.saveImage).toHaveBeenCalledWith(
      expect.objectContaining({ folder: 'avatars' }),
    );
    expect(storageAdapter.deleteFile).toHaveBeenCalledWith('avatars/old.png');
  });
});
