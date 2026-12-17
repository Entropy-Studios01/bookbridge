import { Injectable, NotFoundException } from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PrivateUserProfileDto, PublicUserProfileDto, UpdateProfileDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyProfile(userId: string): Promise<PrivateUserProfileDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null, status: UserStatus.ACTIVE },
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

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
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
        ...(dto.city !== undefined ? { city: dto.city.trim() || null } : {}),
        ...(dto.state !== undefined ? { state: dto.state.trim() || null } : {}),
        ...(dto.postalCode !== undefined ? { postalCode: dto.postalCode.trim() || null } : {}),
        ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl.trim() || null } : {}),
      },
    });

    return this.toPrivateProfile(updated);
  }

  async getPublicProfile(userId: string): Promise<PublicUserProfileDto> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null, status: UserStatus.ACTIVE },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        city: true,
        state: true,
        emailVerifiedAt: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl,
      city: user.city,
      state: user.state,
      emailVerified: Boolean(user.emailVerifiedAt),
      memberSince: user.createdAt,
    };
  }

  private toPrivateProfile(user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    preferredLanguage: string;
    interests: string[];
    city: string | null;
    state: string | null;
    postalCode: string | null;
    role: PrivateUserProfileDto['role'];
    emailVerifiedAt: Date | null;
    phoneVerifiedAt: Date | null;
    createdAt: Date;
  }): PrivateUserProfileDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      preferredLanguage: user.preferredLanguage,
      interests: user.interests,
      city: user.city,
      state: user.state,
      postalCode: user.postalCode,
      role: user.role,
      emailVerified: Boolean(user.emailVerifiedAt),
      phoneVerified: Boolean(user.phoneVerifiedAt),
      createdAt: user.createdAt,
    };
  }
}
