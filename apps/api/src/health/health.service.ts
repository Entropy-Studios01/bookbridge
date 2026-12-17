import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { LivenessResponseDto, ReadinessResponseDto } from './dto/health-response.dto';

@Injectable()
export class HealthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prismaService: PrismaService,
  ) {}

  getLiveness(): LivenessResponseDto {
    return {
      status: 'ok',
      service: 'bookbridge-api',
      environment: this.configService.get<string>('NODE_ENV', 'development'),
      timestamp: new Date().toISOString(),
      uptimeSeconds: Number(process.uptime().toFixed(2)),
    };
  }

  async getReadiness(): Promise<ReadinessResponseDto> {
    const dbHealth = await this.prismaService.checkHealth();

    return {
      status: dbHealth.ok ? 'ready' : 'not_ready',
      service: 'bookbridge-api',
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: dbHealth.ok ? 'up' : 'down',
          configured: dbHealth.configured,
          ...(dbHealth.reason ? { reason: dbHealth.reason } : {}),
        },
      },
    };
  }
}
