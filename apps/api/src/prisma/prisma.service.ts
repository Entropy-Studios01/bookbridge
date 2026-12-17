import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { redactString } from '../common/logging/log-redactor';

export interface DatabaseHealthResult {
  configured: boolean;
  ok: boolean;
  reason?: string;
}

const PLACEHOLDER_TOKENS = [
  'PROJECT_REF',
  'YOUR_DB_PASSWORD',
  'CHANGE_ME_LOCAL_PASSWORD',
  'USER:PASSWORD@HOST',
];

export function buildPooledDatabaseUrl(
  rawUrl: string | undefined,
  options: { poolMax: number; connectTimeoutSec: number; poolTimeoutSec: number },
): string | undefined {
  if (!rawUrl || rawUrl.trim().length === 0) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.has('connection_limit')) {
      parsed.searchParams.set('connection_limit', String(options.poolMax));
    }
    if (!parsed.searchParams.has('connect_timeout')) {
      parsed.searchParams.set('connect_timeout', String(options.connectTimeoutSec));
    }
    if (!parsed.searchParams.has('pool_timeout')) {
      parsed.searchParams.set('pool_timeout', String(options.poolTimeoutSec));
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

@Injectable()
export class PrismaService
  extends PrismaClient<Prisma.PrismaClientOptions, 'error' | 'warn'>
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly databaseUrl: string | undefined;

  constructor(private readonly configService: ConfigService) {
    const rawDatabaseUrl = configService.get<string>('DATABASE_URL');
    const poolMax = Number(configService.get<number>('DATABASE_POOL_MAX', 10)) || 10;
    const connectTimeoutSec =
      Number(configService.get<number>('DATABASE_CONNECT_TIMEOUT_SEC', 10)) || 10;
    const poolTimeoutSec = Number(configService.get<number>('DATABASE_POOL_TIMEOUT_SEC', 15)) || 15;

    const pooledUrl = buildPooledDatabaseUrl(rawDatabaseUrl, {
      poolMax,
      connectTimeoutSec,
      poolTimeoutSec,
    });

    super({
      ...(pooledUrl ? { datasources: { db: { url: pooledUrl } } } : {}),
      log: [
        { level: 'error', emit: 'event' },
        { level: 'warn', emit: 'event' },
      ],
    });

    this.databaseUrl = pooledUrl;

    this.$on('error', (event) => {
      this.logger.error(`Database error [${event.target}]: ${redactString(event.message)}`);
    });
    this.$on('warn', (event) => {
      this.logger.warn(`Database warning [${event.target}]: ${redactString(event.message)}`);
    });
  }

  isDatabaseConfigured(): boolean {
    if (!this.databaseUrl || this.databaseUrl.trim().length === 0) {
      return false;
    }

    return !PLACEHOLDER_TOKENS.some((token) => this.databaseUrl!.includes(token));
  }

  async onModuleInit(): Promise<void> {
    if (!this.isDatabaseConfigured()) {
      this.logger.warn(
        'DATABASE_URL is not configured with a live connection string. Skipping eager database connection.',
      );
      return;
    }

    try {
      await this.$connect();
      this.logger.log('Connected to PostgreSQL via Prisma (pooling enabled).');
    } catch (error) {
      this.logger.error(
        'Initial PostgreSQL connection attempt failed.',
        error instanceof Error ? redactString(error.message) : undefined,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.isDatabaseConfigured()) {
      this.logger.log('Closing PostgreSQL connection pool...');
      await this.$disconnect().catch(() => undefined);
    }
  }

  async checkHealth(): Promise<DatabaseHealthResult> {
    if (!this.isDatabaseConfigured()) {
      return {
        configured: false,
        ok: false,
        reason: 'DATABASE_URL is not configured',
      };
    }

    try {
      await this.$queryRaw`SELECT 1`;
      return {
        configured: true,
        ok: true,
      };
    } catch {
      return {
        configured: true,
        ok: false,
        reason: 'Database query failed or connection is unreachable',
      };
    }
  }
}
