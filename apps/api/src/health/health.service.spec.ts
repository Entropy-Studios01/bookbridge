import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  let service: HealthService;
  let prismaService: jest.Mocked<Pick<PrismaService, 'checkHealth'>>;
  let configService: jest.Mocked<Pick<ConfigService, 'get'>>;

  beforeEach(() => {
    prismaService = {
      checkHealth: jest.fn(),
    };
    configService = {
      get: jest.fn().mockReturnValue('test'),
    };

    service = new HealthService(
      configService as unknown as ConfigService,
      prismaService as unknown as PrismaService,
    );
  });

  it('returns liveness payload without leaking secrets', () => {
    const result = service.getLiveness();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('bookbridge-api');
    expect(result.environment).toBe('test');
    expect(typeof result.uptimeSeconds).toBe('number');
    expect(Date.parse(result.timestamp)).not.toBeNaN();
  });

  it('returns ready when database check succeeds', async () => {
    prismaService.checkHealth.mockResolvedValue({ configured: true, ok: true });

    const result = await service.getReadiness();

    expect(result.status).toBe('ready');
    expect(result.checks.database).toEqual({
      status: 'up',
      configured: true,
    });
  });

  it('returns not_ready when database is not configured', async () => {
    prismaService.checkHealth.mockResolvedValue({
      configured: false,
      ok: false,
      reason: 'DATABASE_URL is not configured',
    });

    const result = await service.getReadiness();

    expect(result.status).toBe('not_ready');
    expect(result.checks.database).toEqual({
      status: 'down',
      configured: false,
      reason: 'DATABASE_URL is not configured',
    });
  });
});
