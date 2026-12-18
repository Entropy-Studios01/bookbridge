import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import { createHash } from 'crypto';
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

  it('executes full auth, college, student verification, profile privacy, listing, recently-viewed, order, payment 503, chat read receipt, review, and admin analytics flows against PostgreSQL', async () => {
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

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: sellerRefresh })
      .expect(401);

    // 3. Seed a college via Admin & submit Student Verification
    const college = await prisma.college.create({
      data: {
        name: 'Savitribai Phule Pune University',
        shortName: 'SPPU',
        city: 'Pune',
        state: 'Maharashtra',
        domain: 'unipune.ac.in',
      },
    });

    const collegesRes = await request(app.getHttpServer())
      .get('/api/v1/colleges?q=Pune')
      .expect(200);
    expect(collegesRes.body.total).toBe(1);

    const verifRes = await request(app.getHttpServer())
      .post('/api/v1/me/student-verification')
      .set('Authorization', `Bearer ${buyerToken}`)
      .field('collegeId', college.id)
      .field('studentEmail', 'priya@unipune.ac.in')
      .field('enrollmentNumber', 'SPPU-2026-0042')
      .expect(201);
    expect(verifRes.body.status).toBe('PENDING');

    // 4. Private address & public profile isolation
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

    // 5. Create Book & SALE Listing + Search + Recently Viewed + IDOR Protection
    const bookRes = await request(app.getHttpServer())
      .post('/api/v1/books')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Introduction to Algorithms',
        author: 'Thomas H. Cormen',
        isbn: '978-0-262-04630-5',
        edition: '4th Edition',
        subject: 'Computer Science',
      })
      .expect(201);

    // Non-admin cannot modify shared book catalog entries (RBAC check)
    await request(app.getHttpServer())
      .patch(`/api/v1/books/${bookRes.body.id}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ edition: 'Hijacked Edition' })
      .expect(403);

    const listingRes = await request(app.getHttpServer())
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        bookId: bookRes.body.id,
        collegeId: college.id,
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

    // Buyer views listing with auth -> triggers ListingView with viewerUserId -> shows up in /me/recently-viewed
    await request(app.getHttpServer())
      .get(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);

    const recentViews = await request(app.getHttpServer())
      .get('/api/v1/me/recently-viewed')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);
    expect(recentViews.body).toHaveLength(1);

    // ISBN Lookup (local catalog), Metadata Suggestion (live DB price), & Recommendations
    const isbnLookup = await request(app.getHttpServer())
      .get('/api/v1/books/isbn/978-0-262-04630-5')
      .expect(200);
    expect(isbnLookup.body.source).toBe('LOCAL_CATALOG');
    expect(isbnLookup.body.bookId).toBe(bookRes.body.id);

    const suggestionRes = await request(app.getHttpServer())
      .post('/api/v1/listings/suggest-metadata')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ title: 'Introduction to Algorithms', condition: 'VERY_GOOD' })
      .expect(201);
    expect(suggestionRes.body.suggestedSubject).toBe('Computer Science');
    expect(suggestionRes.body.suggestedPriceRangeInr.median).toBe(650);

    const recRes = await request(app.getHttpServer())
      .get('/api/v1/listings/recommendations?limit=5')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);
    expect(recRes.body).toHaveLength(1);

    const searchRes = await request(app.getHttpServer())
      .get(`/api/v1/listings?q=Cormen&listingType=SALE&collegeId=${college.id}`)
      .expect(200);
    expect(searchRes.body.total).toBe(1);

    // Buyer cannot edit Seller's listing (IDOR check)
    await request(app.getHttpServer())
      .patch(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ priceInr: 1 })
      .expect(403);

    // 6. Order Lifecycle + Payment Gateway unconfigured 503 + TransactionHistory + Review
    const orderRes = await request(app.getHttpServer())
      .post(`/api/v1/listings/${listingId}/requests`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ fulfilmentMethod: 'PICKUP', note: 'Can pick up tomorrow evening.' })
      .expect(201);

    const orderId = orderRes.body.id as string;

    // Without RAZORPAY keys, payment initiation honestly returns 503 (never faked!)
    await request(app.getHttpServer())
      .post(`/api/v1/payments/orders/${orderId}/initiate`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .set('idempotency-key', 'test-idem-key-1')
      .send({})
      .expect(503);

    // Invalid webhook signature returns 401
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhooks/razorpay')
      .set('x-razorpay-signature', 'bad-sig')
      .send({ id: 'evt_1', event: 'payment.captured' })
      .expect(401);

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

    // 7. Conversation + Read Receipt + Dashboard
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

    await request(app.getHttpServer())
      .patch(`/api/v1/conversations/${convId}/read`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .expect(200);

    const sellerDash = await request(app.getHttpServer())
      .get('/api/v1/me/dashboard')
      .set('Authorization', `Bearer ${sellerToken}`)
      .expect(200);
    expect(sellerDash.body.activeConversations).toBe(1);

    // 8. Reports & Admin RBAC + Student Verification Approval + Analytics
    const reportRes = await request(app.getHttpServer())
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        targetType: 'LISTING',
        targetId: listingId,
        reason: 'Test report check',
      })
      .expect(201);

    await request(app.getHttpServer())
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(403);

    await prisma.user.update({
      where: { id: buyerId },
      data: { roles: [UserRole.BUYER, UserRole.ADMIN] },
    });

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/student-verifications/${verifRes.body.id}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ status: 'APPROVED', reviewNote: 'College email confirmed' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/reports/${reportRes.body.id}`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ status: 'RESOLVED', notes: 'Verified in integration test' })
      .expect(200);

    const analyticsRes = await request(app.getHttpServer())
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${buyerToken}`)
      .expect(200);
    expect(analyticsRes.body.users.studentVerified).toBe(1);
    expect(analyticsRes.body.colleges.totalColleges).toBe(1);
    expect(analyticsRes.body.moderation.totalAuditLogs).toBe(2);
  }, 30000);

  it('executes Stage K profile edit/avatar, listing edit/delete authorization, student ID document upload/security, and password reset against PostgreSQL', async () => {
    const ownerReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'StageK Owner',
        email: 'stagek.owner@example.com',
        password: 'Password123',
        city: 'Jaipur',
        state: 'Rajasthan',
      })
      .expect(201);
    const ownerToken = ownerReg.body.accessToken as string;

    const otherReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'StageK Other',
        email: 'stagek.other@example.com',
        password: 'Password123',
      })
      .expect(201);
    const otherToken = otherReg.body.accessToken as string;

    // 1. Profile edit + avatar upload
    const updatedProfile = await request(app.getHttpServer())
      .patch('/api/v1/me/profile')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'StageK Updated', city: 'Pune', state: 'Maharashtra', bio: 'CSE student' })
      .expect(200);
    expect(updatedProfile.body.name).toBe('StageK Updated');
    expect(updatedProfile.body.city).toBe('Pune');

    const pngStub = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const avatarRes = await request(app.getHttpServer())
      .post('/api/v1/me/avatar')
      .set('Authorization', `Bearer ${ownerToken}`)
      .attach('file', pngStub, { filename: 'avatar.png', contentType: 'image/png' })
      .expect(201);
    expect(avatarRes.body.avatarUrl).toMatch(/^\/uploads\/avatars\/.+\.png$/);

    // 2. Listing create -> owner edit -> non-owner blocked -> owner delete
    const createdListing = await request(app.getHttpServer())
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        listingType: 'SALE',
        title: 'Stage K Operating Systems',
        author: 'Silberschatz',
        subject: 'Computer Science',
        description: 'Clean textbook with minimal notes for OS.',
        condition: 'VERY_GOOD',
        priceInr: 400,
        city: 'Pune',
        state: 'Maharashtra',
      })
      .expect(201);
    const listingId = createdListing.body.id as string;

    await request(app.getHttpServer())
      .patch(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ title: 'Unauthorized Edit' })
      .expect(403);

    const edited = await request(app.getHttpServer())
      .patch(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Stage K Operating Systems 10th Ed', priceInr: 450 })
      .expect(200);
    expect(edited.body.priceInr).toBe(450);

    await request(app.getHttpServer())
      .delete(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/v1/listings/${listingId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    await request(app.getHttpServer()).get(`/api/v1/listings/${listingId}`).expect(404);

    // 3. Student verification multipart ID upload + private document access control
    const verifUpload = await request(app.getHttpServer())
      .post('/api/v1/me/student-verification')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('enrollmentNumber', 'SK-2026-099')
      .attach('file', pngStub, { filename: 'student-id.png', contentType: 'image/png' })
      .expect(201);

    const mineRes = await request(app.getHttpServer())
      .get('/api/v1/me/student-verification')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(mineRes.body[0].hasDocument).toBe(true);
    expect(mineRes.body[0].documentKey).toBeUndefined();

    // Non-owner blocked from viewing document (403); owner allowed (200)
    await request(app.getHttpServer())
      .get(`/api/v1/student-verifications/${verifUpload.body.id}/document`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/v1/student-verifications/${verifUpload.body.id}/document`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    // 4. Forgot password + verify code + reset password + login with new password
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'stagek.owner@example.com' })
      .expect(200);

    // Insert deterministic known reset token hash for live DB E2E verification
    const knownCode = '654321';
    const knownHash = createHash('sha256')
      .update(`stagek.owner@example.com:${knownCode}`)
      .digest('hex');
    await prisma.passwordResetToken.updateMany({
      where: { userId: ownerReg.body.user.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    await prisma.passwordResetToken.create({
      data: {
        userId: ownerReg.body.user.id,
        tokenHash: knownHash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    const verifyCodeRes = await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password/verify-code')
      .send({ email: 'stagek.owner@example.com', code: knownCode })
      .expect(200);
    expect(verifyCodeRes.body.valid).toBe(true);

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({
        email: 'stagek.owner@example.com',
        code: knownCode,
        newPassword: 'UpdatedPass#2026',
      })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'stagek.owner@example.com', password: 'Password123' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'stagek.owner@example.com', password: 'UpdatedPass#2026' })
      .expect(200);
  }, 30000);
});

async function cleanDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE payment_refunds, payment_transactions, webhook_events, student_verifications, admin_audit_logs, blocked_users, reports, notifications, reviews, wishlist_items, wishlists, message_attachments, messages, conversation_participants, conversations, transaction_history, exchange_proposals, donation_requests, purchase_requests, order_items, orders, listing_views, listing_images, listings, books, book_categories, phone_otp_challenges, password_reset_tokens, verification_tokens, refresh_tokens, user_addresses, user_preferences, user_profiles, colleges, users RESTART IDENTITY CASCADE;',
  );
}
