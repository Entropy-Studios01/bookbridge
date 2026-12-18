import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client';
import { STORAGE_ADAPTER, StorageAdapter } from '../common/storage/storage.adapter';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateAddressDto,
  PrivateUserProfileDto,
  PublicUserProfileDto,
  UpdateProfileDto,
} from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional()
    @Inject(STORAGE_ADAPTER)
    private readonly storageAdapter?: StorageAdapter,
  ) {}

  async getMyProfile(userId: string): Promise<PrivateUserProfileDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null, status: UserStatus.ACTIVE },
      include: { profile: true, preference: true },
    });

    if (!user) {
      throw new NotFoundException('User profile not found');
    }

    return this.toPrivateProfile(user);
  }

  async updateMyProfile(userId: string, dto: UpdateProfileDto): Promise<PrivateUserProfileDto> {
    const existing = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null, status: UserStatus.ACTIVE },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('User profile not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userProfile.upsert({
        where: { userId },
        create: {
          userId,
          name: dto.name?.trim() || 'Reader',
          bio: dto.bio?.trim() || null,
          city: dto.city?.trim() || null,
          state: dto.state?.trim() || null,
          avatarUrl: dto.avatarUrl?.trim() || null,
        },
        update: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.bio !== undefined ? { bio: dto.bio.trim() || null } : {}),
          ...(dto.city !== undefined ? { city: dto.city.trim() || null } : {}),
          ...(dto.state !== undefined ? { state: dto.state.trim() || null } : {}),
          ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl.trim() || null } : {}),
        },
      });

      await tx.userPreference.upsert({
        where: { userId },
        create: {
          userId,
          preferredLanguage: dto.preferredLanguage?.trim() || 'en',
          interests: dto.interests
            ? Array.from(new Set(dto.interests.map((item) => item.trim()).filter(Boolean)))
            : [],
          emailNotifications: dto.emailNotifications ?? true,
          inAppNotifications: dto.inAppNotifications ?? true,
        },
        update: {
          ...(dto.preferredLanguage !== undefined
            ? { preferredLanguage: dto.preferredLanguage.trim() }
            : {}),
          ...(dto.interests !== undefined
            ? {
                interests: Array.from(
                  new Set(dto.interests.map((item) => item.trim()).filter(Boolean)),
                ),
              }
            : {}),
          ...(dto.emailNotifications !== undefined
            ? { emailNotifications: dto.emailNotifications }
            : {}),
          ...(dto.inAppNotifications !== undefined
            ? { inAppNotifications: dto.inAppNotifications }
            : {}),
        },
      });
    });

    return this.getMyProfile(userId);
  }

  async uploadMyAvatar(
    userId: string,
    file: Express.Multer.File | undefined,
  ): Promise<PrivateUserProfileDto> {
    if (!file) {
      throw new BadRequestException('Avatar image file is required');
    }
    if (!this.storageAdapter) {
      throw new BadRequestException('Image storage adapter is not configured');
    }

    const existing = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null, status: UserStatus.ACTIVE },
      select: { id: true, profile: { select: { avatarUrl: true } } },
    });

    if (!existing) {
      throw new NotFoundException('User profile not found');
    }

    const stored = await this.storageAdapter.saveImage({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      folder: 'avatars',
    });

    try {
      await this.prisma.userProfile.upsert({
        where: { userId },
        create: {
          userId,
          name: 'Reader',
          avatarUrl: stored.publicUrl,
        },
        update: {
          avatarUrl: stored.publicUrl,
        },
      });
    } catch (error) {
      await this.storageAdapter.deleteFile(stored.storageKey).catch(() => undefined);
      throw error;
    }

    const previousAvatar = existing.profile?.avatarUrl;
    if (previousAvatar && previousAvatar.startsWith('/uploads/avatars/')) {
      const prevKey = previousAvatar.replace(/^\/uploads\//, '');
      await this.storageAdapter.deleteFile(prevKey).catch(() => undefined);
    }

    return this.getMyProfile(userId);
  }

  async listMyAddresses(userId: string) {
    return this.prisma.userAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async addMyAddress(userId: string, dto: CreateAddressDto) {
    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.userAddress.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.userAddress.create({
        data: {
          userId,
          label: dto.label?.trim() || 'Home',
          line1: dto.line1.trim(),
          line2: dto.line2?.trim() || null,
          city: dto.city.trim(),
          state: dto.state.trim(),
          postalCode: dto.postalCode.trim(),
          isDefault: dto.isDefault ?? false,
        },
      });
    });
  }

  async removeMyAddress(userId: string, addressId: string): Promise<{ message: string }> {
    const existing = await this.prisma.userAddress.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Address not found');
    }
    await this.prisma.userAddress.delete({ where: { id: addressId } });
    return { message: 'Address removed' };
  }

  async blockUser(blockerId: string, targetUserId: string, reason?: string) {
    if (blockerId === targetUserId) {
      throw new BadRequestException('You cannot block yourself');
    }
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });
    if (!target) {
      throw new NotFoundException('User not found');
    }
    return this.prisma.blockedUser.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId: targetUserId } },
      update: { reason: reason?.trim() || null },
      create: { blockerId, blockedId: targetUserId, reason: reason?.trim() || null },
    });
  }

  async unblockUser(blockerId: string, targetUserId: string): Promise<{ message: string }> {
    await this.prisma.blockedUser.deleteMany({
      where: { blockerId, blockedId: targetUserId },
    });
    return { message: 'User unblocked' };
  }

  async getPublicProfile(userId: string): Promise<PublicUserProfileDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null, status: UserStatus.ACTIVE },
      select: {
        id: true,
        emailVerifiedAt: true,
        createdAt: true,
        profile: {
          select: {
            name: true,
            bio: true,
            avatarUrl: true,
            city: true,
            state: true,
          },
        },
      },
    });

    if (!user || !user.profile) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      name: user.profile.name,
      bio: user.profile.bio,
      avatarUrl: user.profile.avatarUrl,
      city: user.profile.city,
      state: user.profile.state,
      emailVerified: Boolean(user.emailVerifiedAt),
      memberSince: user.createdAt,
    };
  }

  private toPrivateProfile(user: {
    id: string;
    email: string;
    phone: string | null;
    roles: UserRole[];
    emailVerifiedAt: Date | null;
    phoneVerifiedAt: Date | null;
    createdAt: Date;
    profile: {
      name: string;
      bio: string | null;
      avatarUrl: string | null;
      city: string | null;
      state: string | null;
    } | null;
    preference: {
      preferredLanguage: string;
      interests: string[];
    } | null;
  }): PrivateUserProfileDto {
    return {
      id: user.id,
      name: user.profile?.name ?? 'Reader',
      bio: user.profile?.bio ?? null,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.profile?.avatarUrl ?? null,
      preferredLanguage: user.preference?.preferredLanguage ?? 'en',
      interests: user.preference?.interests ?? [],
      city: user.profile?.city ?? null,
      state: user.profile?.state ?? null,
      roles: user.roles,
      emailVerified: Boolean(user.emailVerifiedAt),
      phoneVerified: Boolean(user.phoneVerifiedAt),
      createdAt: user.createdAt,
    };
  }
}
