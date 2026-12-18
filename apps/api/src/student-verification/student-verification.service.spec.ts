import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { StudentVerificationStatus, UserRole } from '@prisma/client';
import { StorageAdapter } from '../common/storage/storage.adapter';
import { PrismaService } from '../prisma/prisma.service';
import { StudentVerificationService } from './student-verification.service';

describe('StudentVerificationService', () => {
  let service: StudentVerificationService;
  let prisma: {
    studentVerification: {
      findFirst: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    college: {
      findUnique: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let storageAdapter: jest.Mocked<StorageAdapter>;

  beforeEach(() => {
    prisma = {
      studentVerification: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      college: {
        findUnique: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    storageAdapter = {
      saveImage: jest.fn(),
      deleteFile: jest.fn().mockResolvedValue(undefined),
    };
    service = new StudentVerificationService(prisma as unknown as PrismaService, storageAdapter);
  });

  describe('submit', () => {
    it('throws BadRequestException when no proof (email, enrollmentNumber, or file) is provided', async () => {
      await expect(service.submit('user-1', {})).rejects.toThrow(BadRequestException);
      expect(prisma.studentVerification.findFirst).not.toHaveBeenCalled();
      expect(storageAdapter.saveImage).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when user already has a PENDING verification request', async () => {
      prisma.studentVerification.findFirst.mockResolvedValue({ id: 'ver-1' });

      await expect(
        service.submit('user-1', { studentEmail: 'student@iitb.ac.in' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.studentVerification.create).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when user is already APPROVED', async () => {
      prisma.studentVerification.findFirst.mockResolvedValue({
        id: 'ver-approved',
        status: StudentVerificationStatus.APPROVED,
      });

      await expect(
        service.submit('user-1', { studentEmail: 'student@iitb.ac.in' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.studentVerification.create).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when collegeId does not exist', async () => {
      prisma.studentVerification.findFirst.mockResolvedValue(null);
      prisma.college.findUnique.mockResolvedValue(null);

      await expect(
        service.submit('user-1', {
          collegeId: 'missing-college',
          enrollmentNumber: '21B030042',
        }),
      ).rejects.toThrow(NotFoundException);
      expect(storageAdapter.saveImage).not.toHaveBeenCalled();
    });

    it('uploads ID card image and creates a PENDING verification request', async () => {
      prisma.studentVerification.findFirst.mockResolvedValue(null);
      prisma.college.findUnique.mockResolvedValue({ id: 'college-1' });
      storageAdapter.saveImage.mockResolvedValue({
        storageKey: 'verifications/id-card.jpg',
        publicUrl: '/uploads/verifications/id-card.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1234,
      });
      const created = {
        id: 'ver-1',
        userId: 'user-1',
        collegeId: 'college-1',
        documentUrl: '/uploads/verifications/id-card.jpg',
        documentKey: 'verifications/id-card.jpg',
        status: StudentVerificationStatus.PENDING,
      };
      prisma.studentVerification.create.mockResolvedValue(created);

      const file = {
        buffer: Buffer.from([0xff, 0xd8, 0xff]),
        originalname: 'id-card.jpg',
        mimetype: 'image/jpeg',
      } as Express.Multer.File;

      const result = await service.submit('user-1', { collegeId: 'college-1' }, file);

      expect(result).toEqual(created);
      expect(storageAdapter.saveImage).toHaveBeenCalledWith({
        buffer: file.buffer,
        originalName: 'id-card.jpg',
        mimeType: 'image/jpeg',
        folder: 'verifications',
      });
      expect(prisma.studentVerification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          collegeId: 'college-1',
          studentEmail: null,
          enrollmentNumber: null,
          documentUrl: '/uploads/verifications/id-card.jpg',
          documentKey: 'verifications/id-card.jpg',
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
    });
  });

  describe('review', () => {
    it('approves pending verification, updates userProfile.collegeId, and writes AdminAuditLog', async () => {
      prisma.studentVerification.findUnique.mockResolvedValue({
        id: 'ver-1',
        userId: 'user-1',
        collegeId: 'college-1',
        status: StudentVerificationStatus.PENDING,
      });

      const tx = {
        studentVerification: {
          update: jest.fn().mockResolvedValue({
            id: 'ver-1',
            status: StudentVerificationStatus.APPROVED,
            reviewedById: 'admin-1',
          }),
        },
        userProfile: {
          upsert: jest.fn().mockResolvedValue({ userId: 'user-1', collegeId: 'college-1' }),
        },
        adminAuditLog: {
          create: jest.fn().mockResolvedValue({ id: 'log-1' }),
        },
      };
      prisma.$transaction.mockImplementation(async (cb: (client: typeof tx) => unknown) => cb(tx));

      const result = await service.review('admin-1', 'ver-1', {
        status: StudentVerificationStatus.APPROVED,
        reviewNote: 'Verified institute ID card',
      });

      expect(result.status).toBe(StudentVerificationStatus.APPROVED);
      expect(tx.studentVerification.update).toHaveBeenCalledWith({
        where: { id: 'ver-1' },
        data: {
          status: StudentVerificationStatus.APPROVED,
          reviewedById: 'admin-1',
          reviewNote: 'Verified institute ID card',
          verifiedAt: expect.any(Date),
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
      expect(tx.userProfile.upsert).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        create: {
          userId: 'user-1',
          name: 'Reader',
          collegeId: 'college-1',
        },
        update: {
          collegeId: 'college-1',
        },
      });
      expect(tx.adminAuditLog.create).toHaveBeenCalledWith({
        data: {
          adminId: 'admin-1',
          action: 'STUDENT_VERIFICATION_APPROVED',
          targetType: 'STUDENT_VERIFICATION',
          targetId: 'ver-1',
          notes: 'Verified institute ID card',
        },
      });
    });

    it('rejects pending verification without updating userProfile and writes AdminAuditLog', async () => {
      prisma.studentVerification.findUnique.mockResolvedValue({
        id: 'ver-2',
        userId: 'user-2',
        collegeId: 'college-1',
        status: StudentVerificationStatus.PENDING,
      });

      const tx = {
        studentVerification: {
          update: jest.fn().mockResolvedValue({
            id: 'ver-2',
            status: StudentVerificationStatus.REJECTED,
            reviewedById: 'admin-1',
          }),
        },
        userProfile: {
          upsert: jest.fn(),
        },
        adminAuditLog: {
          create: jest.fn().mockResolvedValue({ id: 'log-2' }),
        },
      };
      prisma.$transaction.mockImplementation(async (cb: (client: typeof tx) => unknown) => cb(tx));

      const result = await service.review('admin-1', 'ver-2', {
        status: StudentVerificationStatus.REJECTED,
        reviewNote: 'Blurry ID card',
      });

      expect(result.status).toBe(StudentVerificationStatus.REJECTED);
      expect(tx.userProfile.upsert).not.toHaveBeenCalled();
      expect(tx.adminAuditLog.create).toHaveBeenCalledWith({
        data: {
          adminId: 'admin-1',
          action: 'STUDENT_VERIFICATION_REJECTED',
          targetType: 'STUDENT_VERIFICATION',
          targetId: 'ver-2',
          notes: 'Blurry ID card',
        },
      });
    });
  });

  describe('access control & redaction', () => {
    it('redacts internal documentKey from getMine and maps documentUrl to protected endpoint', async () => {
      prisma.studentVerification.findMany.mockResolvedValue([
        {
          id: 'ver-1',
          userId: 'user-1',
          collegeId: null,
          studentEmail: 'a@b.ac.in',
          enrollmentNumber: null,
          documentUrl: '/uploads/verifications/secret.jpg',
          documentKey: 'verifications/secret.jpg',
          status: StudentVerificationStatus.PENDING,
          reviewNote: null,
          verifiedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          college: null,
        },
      ]);

      const rows = await service.getMine('user-1');
      expect(rows[0].documentUrl).toBe('/api/v1/student-verifications/ver-1/document');
      expect(rows[0].hasDocument).toBe(true);
      expect((rows[0] as Record<string, unknown>).documentKey).toBeUndefined();
    });

    it('blocks non-owner non-admin users from accessing verification documents', async () => {
      prisma.studentVerification.findUnique.mockResolvedValue({
        id: 'ver-1',
        userId: 'owner-1',
        documentKey: 'verifications/id.jpg',
        documentUrl: '/uploads/verifications/id.jpg',
      });

      await expect(
        service.getDocumentForActor('ver-1', {
          id: 'other-user',
          email: 'other@example.com',
          roles: [UserRole.BUYER],
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
