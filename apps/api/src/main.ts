import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
    bufferLogs: true,
  });

  configureApp(app);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 4000);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.log(`Received ${signal}; shutting down BOOKBRIDGE API gracefully...`);

    const forceTimer = setTimeout(() => {
      logger.error('Graceful shutdown timed out after 10s; forcing exit.');
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    try {
      await app.close();
      clearTimeout(forceTimer);
      logger.log('BOOKBRIDGE API shut down cleanly.');
      process.exit(0);
    } catch (error) {
      clearTimeout(forceTimer);
      logger.error(
        'Error during graceful shutdown',
        error instanceof Error ? error.stack : undefined,
      );
      process.exit(1);
    }
  };

  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));

  await app.listen(port);
  logger.log(`BOOKBRIDGE API listening on http://localhost:${port}/${apiPrefix}`);
}

void bootstrap();
