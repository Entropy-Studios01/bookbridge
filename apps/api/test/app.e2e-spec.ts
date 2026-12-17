import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

describe('BOOKBRIDGE API Phase 0 (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        isDatabaseConfigured: () => false,
        checkHealth: async () => ({
          configured: false,
          ok: false,
          reason: 'DATABASE_URL is not configured',
        }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health returns liveness ok with security headers', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe('bookbridge-api');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  it('GET /api/v1/health/ready returns 503 when database is not configured', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health/ready').expect(503);

    expect(response.body.status).toBe('not_ready');
    expect(response.body.checks.database).toEqual({
      status: 'down',
      configured: false,
      reason: 'DATABASE_URL is not configured',
    });
  });

  it('GET /api/docs-json serves OpenAPI specification', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json').expect(200);

    expect(response.body.info.title).toBe('BOOKBRIDGE API');
    expect(response.body.paths['/api/v1/health']).toBeDefined();
  });
});
