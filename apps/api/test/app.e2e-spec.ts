import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

describe('BOOKBRIDGE API Routes & OpenAPI (e2e)', () => {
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

  it('requires JWT authentication on private, verification, payment, and admin endpoints', async () => {
    await request(app.getHttpServer()).get('/api/v1/me/profile').expect(401);
    await request(app.getHttpServer()).get('/api/v1/me/dashboard').expect(401);
    await request(app.getHttpServer()).get('/api/v1/me/recently-viewed').expect(401);
    await request(app.getHttpServer()).get('/api/v1/me/student-verification').expect(401);
    await request(app.getHttpServer()).get('/api/v1/me/payments').expect(401);
    await request(app.getHttpServer()).get('/api/v1/me/requests').expect(401);
    await request(app.getHttpServer()).get('/api/v1/conversations').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/overview').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/analytics').expect(401);
  });

  it('POST /api/v1/auth/register rejects invalid or non-whitelisted fields', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
        role: 'ADMIN',
      })
      .expect(400);

    expect(response.body.statusCode).toBe(400);
  });

  it('GET /api/docs-json serves OpenAPI spec including all marketplace modules', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json').expect(200);

    expect(response.body.info.title).toBe('BOOKBRIDGE API');
    expect(response.body.paths['/api/v1/health']).toBeDefined();
    expect(response.body.paths['/api/v1/auth/register']).toBeDefined();
    expect(response.body.paths['/api/v1/colleges']).toBeDefined();
    expect(response.body.paths['/api/v1/me/student-verification']).toBeDefined();
    expect(response.body.paths['/api/v1/listings']).toBeDefined();
    expect(response.body.paths['/api/v1/listings/recommendations']).toBeDefined();
    expect(response.body.paths['/api/v1/listings/suggest-metadata']).toBeDefined();
    expect(response.body.paths['/api/v1/books/isbn/{isbn}']).toBeDefined();
    expect(response.body.paths['/api/v1/me/recently-viewed']).toBeDefined();
    expect(response.body.paths['/api/v1/me/dashboard']).toBeDefined();
    expect(response.body.paths['/api/v1/listings/{id}/requests']).toBeDefined();
    expect(response.body.paths['/api/v1/listings/{id}/exchange-proposals']).toBeDefined();
    expect(response.body.paths['/api/v1/payments/orders/{orderId}/initiate']).toBeDefined();
    expect(response.body.paths['/api/v1/conversations']).toBeDefined();
    expect(response.body.paths['/api/v1/conversations/{id}/read']).toBeDefined();
    expect(response.body.paths['/api/v1/me/wishlist']).toBeDefined();
    expect(response.body.paths['/api/v1/reports']).toBeDefined();
    expect(response.body.paths['/api/v1/admin/reports']).toBeDefined();
    expect(response.body.paths['/api/v1/admin/analytics']).toBeDefined();
  });
});
