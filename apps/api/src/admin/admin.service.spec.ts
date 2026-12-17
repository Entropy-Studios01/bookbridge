import { ReportStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  it('writes an admin_audit_logs entry when moderating a report', async () => {
    const tx = {
      report: {
        update: jest.fn().mockResolvedValue({ id: 'rep-1', status: ReportStatus.RESOLVED }),
      },
      adminAuditLog: { create: jest.fn().mockResolvedValue({ id: 'log-1' }) },
    };
    const prisma = {
      report: {
        findUnique: jest.fn().mockResolvedValue({ id: 'rep-1', status: ReportStatus.OPEN }),
      },
      $transaction: jest.fn(async (cb: (client: typeof tx) => unknown) => cb(tx)),
    } as unknown as PrismaService;

    const service = new AdminService(prisma);
    const result = await service.moderateReport('admin-1', 'rep-1', {
      status: ReportStatus.RESOLVED,
      notes: 'Removed pirated listing',
    });

    expect(result.status).toBe(ReportStatus.RESOLVED);
    expect(tx.adminAuditLog.create).toHaveBeenCalledWith({
      data: {
        adminId: 'admin-1',
        action: 'REPORT_RESOLVED',
        targetType: 'REPORT',
        targetId: 'rep-1',
        notes: 'Removed pirated listing',
      },
    });
  });
});
