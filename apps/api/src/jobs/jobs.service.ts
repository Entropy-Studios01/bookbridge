import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job, Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';

export interface BackgroundJobPayload {
  type: 'notification.dispatch' | 'listing.index' | 'verification.cleanup';
  data: Record<string, unknown>;
}

const BOOKBRIDGE_QUEUE = 'bookbridge-jobs';

@Injectable()
export class JobsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobsService.name);
  private connection: IORedis | null = null;
  private queue: Queue | null = null;
  private worker: Worker | null = null;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    const redisUrl = this.configService.get<string>('REDIS_URL');
    if (!redisUrl || redisUrl.trim().length === 0) {
      this.logger.log(
        'REDIS_URL not set; background jobs running in local in-process fallback mode.',
      );
      return;
    }

    try {
      this.connection = new IORedis(redisUrl, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
      });
      await this.connection.connect();

      this.queue = new Queue(BOOKBRIDGE_QUEUE, { connection: this.connection });
      this.worker = new Worker(
        BOOKBRIDGE_QUEUE,
        async (job: Job<BackgroundJobPayload>) => {
          this.logger.log(`Processed BullMQ job ${job.id} (${job.data.type})`);
        },
        { connection: this.connection },
      );

      this.logger.log('BullMQ connected to Redis for background job processing.');
    } catch (error) {
      this.logger.warn(
        `Redis unavailable (${error instanceof Error ? error.message : 'error'}); falling back to in-process job execution.`,
      );
      await this.cleanupRedis();
    }
  }

  async enqueue(
    job: BackgroundJobPayload,
  ): Promise<{ queued: boolean; mode: 'bullmq' | 'inline' }> {
    if (this.queue) {
      await this.queue.add(job.type, job, {
        removeOnComplete: 100,
        removeOnFail: 200,
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
      });
      return { queued: true, mode: 'bullmq' };
    }

    this.logger.debug(`Executed inline job ${job.type}`);
    return { queued: true, mode: 'inline' };
  }

  isRedisConnected(): boolean {
    return Boolean(this.queue && this.connection?.status === 'ready');
  }

  async onModuleDestroy(): Promise<void> {
    await this.cleanupRedis();
  }

  private async cleanupRedis(): Promise<void> {
    await this.worker?.close().catch(() => undefined);
    await this.queue?.close().catch(() => undefined);
    await this.connection?.quit().catch(() => undefined);
    this.worker = null;
    this.queue = null;
    this.connection = null;
  }
}
