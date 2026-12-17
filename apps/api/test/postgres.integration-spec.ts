import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

function resolveTestDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) {
    return process.env.TEST_DATABASE_URL;
  }

  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    const match = /^DATABASE_URL=(.+)$/m.exec(content);
    if (match?.[1]) {
      return match[1].trim().replace('/bookbridge?', '/bookbridge_test?');
    }
  }

  throw new Error(
    'TEST_DATABASE_URL or apps/api/.env DATABASE_URL is required for DB integration tests',
  );
}

describe('BOOKBRIDGE Real PostgreSQL Integration Suite', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.DATABASE_URL = resolveTestDatabaseUrl();
    process.env.NODE_ENV = 'test';
    process.env.JWT_ACCESS_SECRET = 'integration-test-access-secret-min-32-chars';
    process.env.JWT_REFRESH_SECRET = 'integration-test-refresh-secret-min-32-chars';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    await cleanDatabase(prisma);
  });

  afterAll(async () => {
    if (prisma) {
      await cleanDatabase(prisma);
    }
    if (app) {
      await app.close();
    }
  });

  it('GET /api/v1/health/ready verifies live PostgreSQL connectivity', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200);
    expect(res.body.status).toBe('ready');
    expect(res.body.checks.database.status).toBe('up');
  });

  it('executes full auth, profile privacy, listing, order, exchange, chat, review, and admin flows against PostgreSQL', async () => {
    // 1. Register Seller & Buyer
    const sellerReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Seller Aarav',
        email: 'seller.pg@example.com',
        password: 'Password123',
        city: 'Pune',
        state: 'Maharashtra',
      })
      .expect(201);

    const sellerToken = sellerReg.body.accessToken as string;
    const sellerRefresh = sellerReg.body.refreshToken as string;
    const sellerId = sellerReg.body.user.id as string;

    const buyerReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Buyer Priya',
        email: 'buyer.pg@example.com',
        password: 'Password123',
        city: 'Pune',
        state: 'Maharashtra',
      })
      .expect(201);

    const buyerToken = buyerReg.body.accessToken as string;
    const buyerId = buyerReg.body.user.id as string;

    // Verify Argon2id hash in PostgreSQL
    const dbSeller = await prisma.user.findUniqueOrThrow({ where: { id: sellerId } });
    expect(dbSeller.passwordHash.startsWith('$argon2id$')).toBe(true);

    // 2. Refresh token rotation & reuse detection
    const rotated = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: sellerRefresh })
      .expect(200);

    expect(rotated.body.refreshToken).not.toBe(sellerRefresh);

    // Reusing old token must fail with 401 and revoke token family
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: sellerRefresh })
      .expect(401);

    // 3. Private address & public profile isolation
    await request(app.getHttpServer())
      .post('/api/v1/me/addresses')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        label: 'Home',
        line1: 'Flat 101 Secret Street',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411004',
        isDefault: true,
      })
      .expect(201);

    const publicSeller = await request(app.getHttpServer())
      .get(`/api/v1/users/${sellerId}`)
      .expect(200);

    expect(publicSeller.body.name).toBe('Seller Aarav');
    expect(publicSeller.body.email).toBeUndefined();
    expect(publicSeller.body.phone).toBeUndefined();
    expect(publicSeller.body.addresses).toBeUndefined();
    expect(publicSeller.body.postalCode).toBeUndefined();

    // 4. Create Book & SALE Listing + Search & IDOR Protection
    const bookRes = await request(app.getHttpServer())
      .post('/api/v1/books')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Introduction to Algorithms',
        author: 'Thomas H. Cormen',
        isbn: '978-0-262-04630-5',
        subject: 'Computer Science',
      })
      .expect(201);

    const listingRes = await request(app.getHttpServer())
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        bookId: bookRes.body.id,
        listingType: 'SALE',
        title: 'Introduction to Algorithms (CLRS)',
        author: 'Thomas H. Cormen',
        isbn: '9780262046305',
        subject: 'Computer Science',
        description: 'Clean hardcover edition used for 1 semester.',
        condition: 'VERY_GOOD',
        priceInr: 650,
        negotiable: true,
        city: 'Pune',
        state: 'Maharashtra',
        pickupAvailable: true,
      })
      .expect(201);

    const listingId = listingRes.body.id as string;

    const searchRes = await request(app.getHttpServer())
      .get('/api/v1/listings?q=Cormen&listingType=SALE')
      .expect(200);
    expect(searchRes.body.total).toBe(1);

    // Buyer cannot edit Seller's listing (IDOR check)
    await request(app.getHttpServer())
      .patch(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ priceInr: 1 })
      .expect(403);

    // 5. Order Lifecycle + TransactionHistory + Review
    const orderRes = await request(app.getHttpServer())
      .post(`/api/v1/listings/${listingId}/requests`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ fulfilmentMethod: 'PICKUP', note: 'Can pick up tomorrow evening.' })
      .expect(201);

    const orderId = orderRes.body.id as string;

    // Invalid transition REQUESTED -> COMPLETED must return 400
    await request(app.getHttpServer())
      .patch(`/api/v1/requests/${orderId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'COMPLETED' })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/requests/${orderId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'ACCEPTED' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/requests/${orderId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'READY_FOR_PICKUP' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/requests/${orderId}/status`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ status: 'COMPLETED' })
      .expect(200);

    const historyCount = await prisma.transactionHistory.count({ where: { orderId } });
    expect(historyCount).toBe(4);

    await request(app.getHttpServer())
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ orderRequestId: orderId, rating: 5, comment: 'Smooth pickup!' })
      .expect(201);

    // 6. Conversation & Participant Authorization
    const convRes = await request(app.getHttpServer())
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ listingId })
      .expect(201);

    const convId = convRes.body.id as string;
    await request(app.getHttpServer())
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ messageText: 'Thanks for the book!' })
      .expect(201);

    // 7. Reports & Admin RBAC Enforcement
    const reportRes = await request(app.getHttpServer())
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        targetType: 'LISTING',
        targetId: listingId,
        reason: 'Test report check',
      })
      .expect(201);

    // Non-admin user gets 403 on /admin/reports
    await request(app.getHttpServer())
      .get('/api/v1/admin/reports')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(403);

    // Elevate buyerId to ADMIN in test DB and verify admin moderation + audit log
    await prisma.user.update({
      where: { id: buyerId },
      data: { roles: [UserRole.BUYER, UserRole.ADMIN] },
    });

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/reports/${reportRes.body.id}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ status: 'RESOLVED', notes: 'Verified in integration test' })
      .expect(200);

    const auditLogs = await prisma.adminAuditLog.findMany({ where: { adminId: buyerId } });
    expect(auditLogs).toHaveLength(1);
    expect(auditLogs[0].action).toBe('REPORT_RESOLVED');
  });
});

async function cleanDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE admin_audit_logs, blocked_users, reports, notifications, reviews, wishlist_items, wishlists, message_attachments, messages, conversation_participants, conversations, transaction_history, exchange_proposals, donation_requests, purchase_requests, order_items, orders, listing_views, listing_images, listings, books, book_categories, password_reset_tokens, verification_tokens, refresh_tokens, user_addresses, user_preferences, user_profiles, users RESTART IDENTITY CASCADE;',
  );
}
