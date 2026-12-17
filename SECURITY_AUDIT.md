# BOOKBRIDGE — Security Controls & Audit Report

This security audit documents the concrete security controls verified directly in the BOOKBRIDGE source code (`apps/api`, `apps/web`, `apps/mobile`, `docker-compose.yml`, `infra/nginx/default.conf`) alongside remaining hardening recommendations for production deployment.

---

## 1. Verified Security Controls in Source

### 1.1 Password Hashing & Token Storage (`apps/api/src/auth/auth.service.ts`)
- **Argon2id Password Hashing**: Passwords are hashed with `argon2` (`type: argon2.argon2id`, `memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`). Verified against live PostgreSQL in `apps/api/test/postgres.integration-spec.ts` (`$argon2id$`).
- **SHA-256 Token Hashing**: Refresh tokens, 6-digit email verification codes (`${email}:${code}`), and password reset codes (`${email}:${code}`) are hashed with `crypto.createHash('sha256')` before persistence in `refresh_tokens`, `verification_tokens`, and `password_reset_tokens`. Raw tokens/codes are never stored in PostgreSQL.
- **Anti-Enumeration Password Reset**: `POST /api/v1/auth/forgot-password` returns a uniform message regardless of whether the email exists, and `POST /api/v1/auth/reset-password` revokes all active refresh tokens for the user on success.

### 1.2 Refresh Token Rotation & Reuse Detection (`apps/api/src/auth/auth.service.ts`)
- Refresh tokens carry `{ sub, jti, familyId, type: 'refresh' }` signed with `JWT_REFRESH_SECRET`.
- Every `POST /api/v1/auth/refresh` runs inside a PostgreSQL transaction:
  - Marks the consumed token `revokedAt = now()` and links `replacedByTokenId` to the newly issued token in the same `familyId`.
  - If a previously revoked token (`storedToken.revokedAt !== null`) is replayed, **the entire `familyId` is immediately revoked** (`revokedAt = now()`) and `401 Unauthorized` (`Refresh token reuse detected`) is returned. Verified against live PostgreSQL in `postgres.integration-spec.ts`.

### 1.3 JWT Authentication & RBAC (`JwtStrategy`, `JwtAuthGuard`, `RolesGuard`)
- **`JwtStrategy` (`apps/api/src/auth/strategies/jwt.strategy.ts`)**: Rejects tokens unless `payload.type === 'access'` and `payload.sub` is present, and queries PostgreSQL on every authenticated request to verify `status === UserStatus.ACTIVE` and `deletedAt === null`.
- **`RolesGuard` (`apps/api/src/common/guards/roles.guard.ts`)**: Enforces `@Roles(...)` metadata (`ADMIN`, `SUPER_ADMIN`). `SUPER_ADMIN` satisfies all role gates; non-matching users receive `403 ForbiddenException`.
- **Privilege Separation (`AdminController`)**: Standard moderation endpoints (`/admin/overview`, `/admin/reports*`, `/admin/listings/:id/status`, `/admin/audit-logs`, `/admin/student-verifications*`, `/admin/analytics`, `POST /colleges`) require `ADMIN` or `SUPER_ADMIN`, while user account suspension/activation (`PATCH /admin/users/:id/status`) is restricted to `SUPER_ADMIN`. All admin moderation actions write an immutable `AdminAuditLog` entry inside the same DB transaction.

### 1.4 IDOR & Ownership Enforcement
- **`UsersService`**: `/me/profile`, `/me/addresses`, `/me/addresses/:id` use `@CurrentUser('id')`; `removeMyAddress` filters by `{ id: addressId, userId }`. `GET /users/:id` projects `PublicUserProfileDto` only (no email, phone, or addresses).
- **`ListingsService`**: `update`, `remove`, `addImage`, and `removeImage` invoke `assertOwnerOrAdmin(existing.ownerId, actor)` (`403` for non-owners/non-admins). Verified in `postgres.integration-spec.ts`.
- **`OrdersService`**: `updateStatus` restricts access to `buyerId` or `sellerId`, and restricts seller progression states (`ACCEPTED`, `CONFIRMED`, `READY_FOR_PICKUP`, `SHIPPED`) to `sellerId`.
- **`ExchangesService`**: `createProposal` verifies `offeredListing` belongs to `proposerId`; `updateStatus` restricts `ACCEPTED`/`DECLINED` to the target owner and `CANCELLED` to the proposer.
- **`PaymentsService`**: `initiateOrderPayment` verifies `order.buyerId === buyerId`; `verifyPayment` verifies `payment.payerId === buyerId`; `refundPayment` restricts refunds to the order's `sellerId` or `ADMIN`/`SUPER_ADMIN`.
- **`NotificationsService` & `ReviewsService`**: `markRead` scopes by `{ id, userId }`; `ReviewsService.create` requires participant membership on a `COMPLETED` order.

### 1.5 Blocked-User & Participant-Only Chat (`ConversationsService`, `ChatGateway`)
- `ConversationsService` enforces `assertParticipant(conversationId, userId)` on `getMessages`, `markRead`, and `sendMessage` (`403 ForbiddenException` for non-participants).
- Bidirectional block checks (`assertNotBlocked` querying `(blockerId = A AND blockedId = B) OR (blockerId = B AND blockedId = A)`) prevent blocked users from creating conversations (`startOrGet`) or sending messages (`sendMessage`).
- `ChatGateway` (`/chat` Socket.IO namespace) requires a valid JWT access token on `handleConnection` (`client.disconnect(true)` when missing/invalid) and delegates `conversation:join`, `message:send`, and `conversation:read` to `ConversationsService` so participant and block checks apply identically over WebSockets.

### 1.6 Magic-Byte File Upload Validation (`apps/api/src/common/storage/`)
- `ListingsController` (`POST /listings/:id/images`) and `StudentVerificationController` (`POST /me/student-verification`) use `multer.memoryStorage()` with a `5 MB` (`5 * 1024 * 1024`) upload cap.
- `validateAndDetectImage()` (`storage.utils.ts`) ignores client-supplied extensions/MIME headers and inspects binary magic bytes:
  - **JPEG**: `FF D8 FF`
  - **PNG**: `89 50 4E 47 0D 0A 1A 0A`
  - **WebP**: `RIFF` + `WEBP`
- Empty files, oversized files, and non-matching payloads (e.g., `.exe` renamed to `.jpg`) throw `400 BadRequestException` (verified in `local-storage.adapter.spec.ts`).
- Files are written with server-generated `randomUUID()` keys, sanitized folder names, and `LocalStorageAdapter` enforces `targetPath.startsWith(this.baseDir + path.sep)` to block path traversal.

### 1.7 HTTP Security Headers, CORS, Validation & Rate Limiting (`app.setup.ts`, `app.module.ts`, `nginx`)
- **Helmet**: Configured with `crossOriginResourcePolicy: { policy: 'cross-origin' }`.
- **CORS**: Restricted via `CORS_ORIGINS` env allowlist with `credentials: true`.
- **Input Validation**: Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) strips and rejects unexpected fields (e.g., `role: 'ADMIN'` on registration returns `400`, verified in `app.e2e-spec.ts`), and UUID route params use `ParseUUIDPipe`.
- **Swagger**: Automatically disabled when `NODE_ENV=production` (`swaggerEnabled && nodeEnv !== 'production'`).
- **Rate Limiting**: Global `ThrottlerGuard` (`THROTTLE_TTL_MS=60000`, `THROTTLE_LIMIT=100`), tightened via `@Throttle` on `/auth/register` (`10/min`), `/auth/login` (`15/min`), `/auth/refresh` (`30/min`), `/auth/verify/request` (`5/min`), `/auth/verify` (`10/min`), `/auth/forgot-password` (`5/min`), `/auth/reset-password` (`5/min`), `POST /listings` (`20/min`), `POST /conversations/:id/messages` (`30/min`), and `POST /reports` (`10/min`).
- **Nginx Reverse Proxy (`infra/nginx/default.conf`)**: Sets `server_tokens off`, `client_max_body_size 10M`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.

### 1.8 Payment & Webhook Cryptography (`PaymentsController`, `RazorpayGatewayAdapter`)
- `main.ts` initializes NestJS with `{ rawBody: true }` so `POST /api/v1/payments/webhooks/razorpay` passes the unparsed `req.rawBody` to `RazorpayGatewayAdapter.verifyWebhookSignature`.
- Both checkout signature verification (`${providerOrderId}|${providerPaymentId}`) and webhook signature verification (`rawBody`) compute **HMAC-SHA256** and compare digests in constant time using `crypto.timingSafeEqual`.
- Invalid webhook signatures are logged to `webhook_events` (`signatureValid: false`) and rejected with `401 Unauthorized` (verified in `postgres.integration-spec.ts`). Processed webhooks are deduplicated via unique `WebhookEvent.eventId`.
- When `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` are unset, `RazorpayGatewayAdapter` fails closed with `503 ServiceUnavailableException` and never mocks payment success.

### 1.9 Secret Hygiene & Database Network Posture
- **No Secret Leakage**: `.env.example`, `apps/api/.env.example`, `docker-compose.yml`, and `infra/nginx/default.conf` contain placeholders and required-var assertions (`:?`) only. `env.validation.ts` aborts startup in `staging`/`production` if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` is under 32 characters. `ConsoleVerificationAdapter` never logs raw OTP codes, and `AllExceptionsFilter` returns generic `"Internal server error"` for unhandled 500s without stack traces.
- **PostgreSQL Hardening**: Local PostgreSQL 17 runs on `127.0.0.1:5432` with `scram-sha-256` authentication (`docs/DATABASE_SETUP.md`). In `docker-compose.yml`, `postgres` and `redis` expose zero host ports (internal Docker bridge network only), while `minio` binds solely to `127.0.0.1:9000` and `127.0.0.1:9001`.

---

## 2. Remaining Production Hardening Recommendations

| Priority | Finding & Location | Recommendation |
| :--- | :--- | :--- |
| **High** | **Public Static Serving of Student Verification ID Images** (`StudentVerificationService.submit` + `app.setup.ts:31`) — Verification documents uploaded with `LocalStorageAdapter` are stored under `uploads/verifications/<uuid>.<ext>` and served by unauthenticated `express.static('/uploads')`. | Serve student ID documents through an authenticated owner/admin download endpoint (`@UseGuards(JwtAuthGuard)`) or a private S3/MinIO bucket with short-lived pre-signed URLs rather than public `/uploads/`. |
| **High** | **Unimplemented Production Email/SMS Provider** (`apps/api/src/auth/adapters/verification-channel.adapter.ts`) — `ConsoleVerificationAdapter` logs a warning and skips delivery when `NODE_ENV=production`. | Implement and bind an SMTP / transactional email adapter (e.g., Nodemailer/SES/Postmark) for `VERIFICATION_CHANNEL_ADAPTER` before production launch. |
| **Medium** | **WebSocket `ChatGateway` CORS & Active-User Check** (`apps/api/src/conversations/chat.gateway.ts:28-64`) — Gateway configures `cors: { origin: true, credentials: true }` and `handleConnection` verifies JWT signature/type without checking PostgreSQL `User.status === ACTIVE && deletedAt === null`. | Restrict `ChatGateway` CORS origins to `CORS_ORIGINS` and verify active/non-deleted user status in PostgreSQL during `handleConnection`. |
| **Medium** | **Catalog Write Access on `BooksController`** (`apps/api/src/books/books.controller.ts:54-73`) — `POST /books` and `PATCH /books/:id` allow any authenticated user (`JwtAuthGuard`) to modify shared `Book` catalog records. | Restrict `PATCH /books/:id` to `ADMIN`/`SUPER_ADMIN` (or record `createdById` ownership). |
| **Medium** | **Client Token Storage** (`apps/web/src/lib/api-client.ts`, `apps/mobile/lib/features/auth/auth_provider.dart`) — Web stores `accessToken`/`refreshToken` in `localStorage`; mobile keeps tokens in memory without secure persistence. | Migrate web refresh tokens to `HttpOnly; Secure; SameSite=Lax` cookies (with CSRF protection), add strict CSP headers in Nginx/Next.js, and use `flutter_secure_storage` on Android. |
| **Medium** | **TLS & Edge Rate Limiting** (`infra/nginx/default.conf`) — HTTPS `443` server block is commented out pending Certbot issuance; no Nginx `limit_req_zone` is configured at the edge. | Provision Let's Encrypt certificates, enable the `443 ssl` block with HTTP→HTTPS `301` redirect and HSTS, and add Nginx `limit_req` on `/api/v1/auth/` and `/api/v1/payments/webhooks/razorpay`. |
| **Low** | **Pre-Release Lint & Mobile Compile Blockers** — `apps/web/src/components/requests-board.tsx:76` fails `eslint` (`react-hooks/purity` on `Date.now()`); `apps/mobile/lib/core/network/api_client.dart:101` fails compilation (`required this.role` vs `roles`). | Fix both issues in CI/CD before building production web/mobile artifacts, and add unit/integration tests for `ChatGateway`, `JobsService`, and `S3StorageAdapter`. |
