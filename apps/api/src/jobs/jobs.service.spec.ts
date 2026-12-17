import { ConfigService } from '@nestjs/config';
import { JobsService } from './jobs.service';

describe('JobsService', () => {
  it('runs in inline fallback mode when REDIS_URL is not configured', async () => {
    const configService = {
      get: jest.fn().mockReturnValue(''),
    } as unknown as ConfigService;

    const service = new JobsService(configService);
    await service.onModuleInit();

    expect(service.isRedisConnected()).toBe(false);
    const result = await service.enqueue({
      type: 'notification.dispatch',
      data: { userId: 'user-1' },
    });
    expect(result).toEqual({ queued: true, mode: 'inline' });

    await service.onModuleDestroy();
  });
});
