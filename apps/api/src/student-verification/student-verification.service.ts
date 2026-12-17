import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { StudentVerificationStatus } from '@prisma/client';
import { STORAGE_ADAPTER, StorageAdapter } from '../common/storage/storage.adapter';
import { PrismaService } from '../prisma/prisma.service';
import { ReviewVerificationDto, SubmitVerificationDto } from './dto/student-verification.dto';

@Injectable()
export class StudentVerificationService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_ADAPTER) private readonly storageAdapter: StorageAdapter,
  ) {}

  /**
   * Submit a student verification request with at least one proof
   * (studentEmail, enrollmentNumber, or student ID card image).
   */
  async submit(userId: string, dto: SubmitVerificationDto, file?: Express.Multer.File) {
    const studentEmail = dto.studentEmail?.trim().toLowerCase() || null;
    const enrollmentNumber = dto.enrollmentNumber?.trim() || null;

    if (!studentEmail && !enrollmentNumber && !file) {
      throw new BadRequestException(
        'Provide at least one verification proof: studentEmail, enrollmentNumber, or ID card file',
      );
    }

    const existingPending = await this.prisma.studentVerification.findFirst({
      where: {
        userId,
        status: StudentVerificationStatus.PENDING,
      },
      select: { id: true },
    });

    if (existingPending) {
      throw new BadRequestException('You already have a pending student verification request');
    }

    if (dto.collegeId) {
      const college = await this.prisma.college.findUnique({
        where: { id: dto.collegeId },
        select: { id: true },
      });
      if (!college) {
        throw new NotFoundException('College not found');
      }
    }

    let documentUrl: string | null = null;
    let documentKey: string | null = null;

    if (file) {
      const stored = await this.storageAdapter.saveImage({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        folder: 'verifications',
      });
      documentUrl = stored.publicUrl;
      documentKey = stored.storageKey;
    }

    try {
      return await this.prisma.studentVerification.create({
        data: {
          userId,
          collegeId: dto.collegeId ?? null,
          studentEmail,
          enrollmentNumber,
          documentUrl,
          documentKey,
          status: StudentVerificationStatus.PENDING,
        },
        include: {
          college: {
            select: {
              id: true,
              name: true,
              shortName: true,
              city: true,
              state: true,
              domain: true,
            },
          },
        },
      });
    } catch (error) {
      if (documentKey && typeof this.storageAdapter.deleteFile === 'function') {
        await this.storageAdapter.deleteFile(documentKey).catch(() => undefined);
      }
      throw error;
    }
  }

  /**
   * List verification requests submitted by the current user, newest first.
   */
  async getMine(userId: string) {
    return this.prisma.studentVerification.findMany({
      where: { userId },
      include: {
        college: {
          select: {
            id: true,
            name: true,
            shortName: true,
            city: true,
            state: true,
            domain: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * List all pending student verification requests for admin review.
   */
  async listPending() {
    return this.prisma.studentVerification.findMany({
      where: { status: StudentVerificationStatus.PENDING },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            profile: {
              select: {
                name: true,
                city: true,
                state: true,
                collegeId: true,
              },
            },
          },
        },
        college: {
          select: {
            id: true,
            name: true,
            shortName: true,
            city: true,
            state: true,
            domain: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Approve or reject a pending verification request inside a transaction,
   * updating the user's profile collegeId on approval and recording an AdminAuditLog.
   */
  async review(adminId: string, verificationId: string, dto: ReviewVerificationDto) {
    const existing = await this.prisma.studentVerification.findUnique({
      where: { id: verificationId },
    });

    if (!existing) {
      throw new NotFoundException('Student verification request not found');
    }

    if (existing.status !== StudentVerificationStatus.PENDING) {
      throw new BadRequestException('Only pending student verification requests can be reviewed');
    }

    const reviewNote = dto.reviewNote?.trim() || null;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.studentVerification.update({
        where: { id: verificationId },
        data: {
          status: dto.status,
          reviewedById: adminId,
          reviewNote,
          verifiedAt: dto.status === StudentVerificationStatus.APPROVED ? new Date() : null,
        },
        include: {
          college: {
            select: {
              id: true,
              name: true,
              shortName: true,
              city: true,
              state: true,
              domain: true,
            },
          },
        },
      });

      if (dto.status === StudentVerificationStatus.APPROVED && existing.collegeId) {
        await tx.userProfile.upsert({
          where: { userId: existing.userId },
          create: {
            userId: existing.userId,
            name: 'Reader',
            collegeId: existing.collegeId,
          },
          update: {
            collegeId: existing.collegeId,
          },
        });
      }

      await tx.adminAuditLog.create({
        data: {
          adminId,
          action: `STUDENT_VERIFICATION_${dto.status}`,
          targetType: 'STUDENT_VERIFICATION',
          targetId: verificationId,
          notes: reviewNote,
        },
      });

      return updated;
    });
  }
}
