import { HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Response } from 'express';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let healthService: jest.Mocked<HealthService>;

  beforeEach(async () => {
    const mockHealthService: jest.Mocked<HealthService> = {
      getLiveness: jest.fn(),
      getReadiness: jest.fn(),
    } as unknown as jest.Mocked<HealthService>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: HealthService, useValue: mockHealthService }],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    healthService = module.get(HealthService);
  });

  it('returns liveness from HealthService', () => {
    const payload = {
      status: 'ok',
      service: 'bookbridge-api',
      environment: 'test',
      timestamp: '2026-12-17T06:00:00.000Z',
      uptimeSeconds: 1.5,
    };
    healthService.getLiveness.mockReturnValue(payload);

    expect(controller.getLiveness()).toEqual(payload);
  });

  it('sets 503 status when readiness check reports not_ready', async () => {
    healthService.getReadiness.mockResolvedValue({
      status: 'not_ready',
      service: 'bookbridge-api',
      timestamp: '2026-12-17T06:00:00.000Z',
      checks: {
        database: {
          status: 'down',
          configured: false,
          reason: 'DATABASE_URL is not configured',
        },
      },
    });

    const mockRes = { status: jest.fn() } as unknown as Response;
    const result = await controller.getReadiness(mockRes);

    expect(mockRes.status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.status).toBe('not_ready');
  });

  it('keeps default 200 status when readiness check reports ready', async () => {
    healthService.getReadiness.mockResolvedValue({
      status: 'ready',
      service: 'bookbridge-api',
      timestamp: '2026-12-17T06:00:00.000Z',
      checks: {
        database: {
          status: 'up',
          configured: true,
        },
      },
    });

    const mockRes = { status: jest.fn() } as unknown as Response;
    const result = await controller.getReadiness(mockRes);

    expect(mockRes.status).not.toHaveBeenCalled();
    expect(result.status).toBe('ready');
  });
});
