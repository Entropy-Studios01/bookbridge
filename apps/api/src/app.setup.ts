import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as express from 'express';
import helmet from 'helmet';
import * as path from 'path';

export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  const corsOriginsRaw = configService.get<string>('CORS_ORIGINS', 'http://localhost:3000');
  const corsOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  const storageDriver = configService.get<string>('STORAGE_DRIVER', 'local');
  if (storageDriver === 'local') {
    const uploadDir = path.resolve(configService.get<string>('LOCAL_UPLOAD_DIR', './uploads'));
    // Serve public listing photos and profile avatars only; student verification IDs require authenticated download.
    app.use('/uploads/listings', express.static(path.join(uploadDir, 'listings')));
    app.use('/uploads/avatars', express.static(path.join(uploadDir, 'avatars')));
  }

  app.setGlobalPrefix(apiPrefix);
  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const swaggerEnabled = configService.get<string>('SWAGGER_ENABLED', 'true') === 'true';
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');

  if (swaggerEnabled && nodeEnv !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('BOOKBRIDGE API')
      .setDescription('REST API for BOOKBRIDGE book marketplace, donation, and exchange platform')
      .setVersion('0.1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        'access-token',
      )
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }
}
