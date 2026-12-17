import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';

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

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly databaseUrl: string | undefined;

  constructor(private readonly configService: ConfigService) {
    super();
    this.databaseUrl = this.configService.get<string>('DATABASE_URL');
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
      this.logger.log('Connected to PostgreSQL via Prisma.');
    } catch (error) {
      this.logger.error(
        'Initial PostgreSQL connection attempt failed.',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.isDatabaseConfigured()) {
      await this.$disconnect();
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
