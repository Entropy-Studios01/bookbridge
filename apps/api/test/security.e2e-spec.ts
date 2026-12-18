import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { JWT_RUNTIME_SECRETS, JwtRuntimeSecrets } from '../src/auth/strategies/jwt.strategy';
import { PrismaService } from '../src/prisma/prisma.service';

describe('BOOKBRIDGE Security Controls (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let secrets: JwtRuntimeSecrets;

  const mockPrisma = {
    isDatabaseConfigured: () => false,
    checkHealth: async () => ({ configured: false, ok: false, reason: 'mock' }),
    user: {
      findFirst: jest.fn(),
    },
    studentVerification: {
      findUnique: jest.fn(),
    },
    conversation: {
      findUnique: jest.fn(),
    },
    order: {
      findUnique: jest.fn(),
    },
    listing: {
      findFirst: jest.fn(),
    },
    paymentTransaction: {
      findUnique: jest.fn(),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    jwtService = app.get(JwtService);
    secrets = app.get<JwtRuntimeSecrets>(JWT_RUNTIME_SECRETS);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects tampered and expired JWT tokens with 401 and attaches x-request-id', async () => {
    const healthRes = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(healthRes.headers['x-request-id']).toBeDefined();

    await request(app.getHttpServer())
      .get('/api/v1/me/profile')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);

    const expiredToken = await jwtService.signAsync(
      { sub: '11111111-1111-4111-8111-111111111111', email: 'u@example.com', type: 'access' },
      { secret: secrets.accessSecret, expiresIn: -10 },
    );

    await request(app.getHttpServer())
      .get('/api/v1/me/profile')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);
  });

  it('enforces RBAC on admin endpoints and book catalog updates', async () => {
    const buyerId = '11111111-1111-4111-8111-111111111111';
    mockPrisma.user.findFirst.mockResolvedValue({
      id: buyerId,
      email: 'buyer@example.com',
      roles: ['BUYER', 'SELLER'],
      status: 'ACTIVE',
      deletedAt: null,
    });

    const buyerToken = await jwtService.signAsync(
      { sub: buyerId, email: 'buyer@example.com', type: 'access' },
      { secret: secrets.accessSecret, expiresIn: '5m' },
    );

    await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch('/api/v1/books/22222222-2222-4222-8222-222222222222')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ title: 'Unauthorized Catalog Edit' })
      .expect(403);
  });

  it('blocks private/loopback SSRF URLs on profile avatarUrl', async () => {
    const userId = '11111111-1111-4111-8111-111111111111';
    mockPrisma.user.findFirst.mockResolvedValue({
      id: userId,
      email: 'user@example.com',
      roles: ['BUYER'],
      status: 'ACTIVE',
      deletedAt: null,
    });

    const token = await jwtService.signAsync(
      { sub: userId, email: 'user@example.com', type: 'access' },
      { secret: secrets.accessSecret, expiresIn: '5m' },
    );

    await request(app.getHttpServer())
      .patch('/api/v1/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarUrl: 'http://169.254.169.254/latest/meta-data/' })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/v1/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarUrl: 'http://127.0.0.1:4000/secret' })
      .expect(400);
  });

  it('blocks cross-user access to student verification ID documents (IDOR)', async () => {
    const attackerId = '33333333-3333-4333-8333-333333333333';
    mockPrisma.user.findFirst.mockResolvedValue({
      id: attackerId,
      email: 'attacker@example.com',
      roles: ['BUYER'],
      status: 'ACTIVE',
      deletedAt: null,
    });
    mockPrisma.studentVerification.findUnique.mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
      userId: '11111111-1111-4111-8111-111111111111',
      documentKey: 'verifications/secret.png',
      documentUrl: '/uploads/verifications/secret.png',
    });

    const attackerToken = await jwtService.signAsync(
      { sub: attackerId, email: 'attacker@example.com', type: 'access' },
      { secret: secrets.accessSecret, expiresIn: '5m' },
    );

    await request(app.getHttpServer())
      .get('/api/v1/student-verifications/44444444-4444-4444-8444-444444444444/document')
      .set('Authorization', `Bearer ${attackerToken}`)
      .expect(403);
  });

  it('never exposes public /uploads/verifications path and rejects unverified payments', async () => {
    await request(app.getHttpServer()).get('/uploads/verifications/test.png').expect(404);

    const buyerId = '11111111-1111-4111-8111-111111111111';
    mockPrisma.user.findFirst.mockResolvedValue({
      id: buyerId,
      email: 'buyer@example.com',
      roles: ['BUYER'],
      status: 'ACTIVE',
      deletedAt: null,
    });
    mockPrisma.paymentTransaction.findUnique.mockResolvedValue({
      id: '55555555-5555-4555-8555-555555555555',
      orderId: '66666666-6666-4666-8666-666666666666',
      payerId: buyerId,
      providerOrderId: 'order_unverified',
      status: 'CREATED',
    });

    const buyerToken = await jwtService.signAsync(
      { sub: buyerId, email: 'buyer@example.com', type: 'access' },
      { secret: secrets.accessSecret, expiresIn: '5m' },
    );

    await request(app.getHttpServer())
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        providerOrderId: 'order_unverified',
        providerPaymentId: 'pay_fake',
        providerSignature: 'bad_signature',
      })
      .expect(400);
  });

  it('blocks unauthorized listing edit/delete (IDOR) and invalid/unauthenticated avatar uploads', async () => {
    const attackerId = '33333333-3333-4333-8333-333333333333';
    const listingId = '77777777-7777-4777-8777-777777777777';
    mockPrisma.user.findFirst.mockResolvedValue({
      id: attackerId,
      email: 'attacker@example.com',
      roles: ['BUYER', 'SELLER'],
      status: 'ACTIVE',
      deletedAt: null,
    });
    mockPrisma.listing.findFirst.mockResolvedValue({
      id: listingId,
      ownerId: '11111111-1111-4111-8111-111111111111',
      listingType: 'SALE',
      priceInr: 300,
      negotiable: false,
      status: 'AVAILABLE',
      deletedAt: null,
    });

    const attackerToken = await jwtService.signAsync(
      { sub: attackerId, email: 'attacker@example.com', type: 'access' },
      { secret: secrets.accessSecret, expiresIn: '5m' },
    );

    await request(app.getHttpServer())
      .patch(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${attackerToken}`)
      .send({ title: 'Unauthorized Listing Edit' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${attackerToken}`)
      .expect(403);

    await request(app.getHttpServer()).post('/api/v1/me/avatar').expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/me/avatar')
      .set('Authorization', `Bearer ${attackerToken}`)
      .attach('file', Buffer.from('not-an-image'), {
        filename: '../../evil.exe',
        contentType: 'image/png',
      })
      .expect(400);
  });
});
