# BOOKBRIDGE — System Architecture

BOOKBRIDGE is a self-hosted **Modular Monolith** book marketplace, donation, and exchange platform comprising a NestJS REST & WebSocket API (`apps/api`), a Next.js App Router web client (`apps/web`), a Flutter Android client (`apps/mobile`), and a PostgreSQL 17 database managed via Prisma ORM.

---

## 1. High-Level System & Modular Monolith Diagram

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        WEB["Next.js 16 Web App (apps/web :3000)"]
        MOB["Flutter Android App (apps/mobile -> 10.0.2.2:4000)"]
    end

    subgraph Edge["Reverse Proxy (Docker Production)"]
        NGINX["Nginx 1.27 (:80 / :443)"]
    end

    subgraph API["NestJS 11 Modular Monolith (apps/api :4000, /api/v1)"]
        direction TB
        HTTP["HTTP Pipeline (Helmet, CORS, ValidationPipe, ThrottlerGuard, AllExceptionsFilter)"]
        WS["Socket.IO ChatGateway (namespace /chat)"]

        subgraph FeatureModules["Domain Modules"]
            AUTH["AuthModule (Argon2id + JWT + Rotation)"]
            USERS["UsersModule (Profiles, Addresses, Blocks)"]
            COL["CollegesModule & StudentVerificationModule"]
            CAT["BooksModule & ListingsModule"]
            TX["OrdersModule & ExchangesModule"]
            PAY["PaymentsModule (RazorpayGatewayAdapter)"]
            CHAT["ConversationsModule"]
            SOC["WishlistModule, ReviewsModule, ReportsModule"]
            ADM["AdminModule & AnalyticsModule & HealthModule"]
        end

        subgraph SharedModules["Global Infrastructure Modules"]
            PRISMA["PrismaModule (PostgreSQL Client)"]
            STORAGE["StorageModule (LocalStorageAdapter | S3StorageAdapter)"]
            JOBS["JobsModule (BullMQ + Redis | Inline Fallback)"]
            NOTIF["NotificationsModule"]
        end
    end

    subgraph DataInfra["Self-Hosted Infrastructure"]
        PG[("PostgreSQL 17 (34 Models, 16 Enums)")]
        REDIS[("Redis 7 (BullMQ Queue)")]
        FS[("Local Disk /uploads")]
        MINIO[("MinIO / S3 Object Storage")]
        RZP["Razorpay REST API & Webhooks"]
    end

    WEB -->|"/api/*, /uploads/*"| NGINX
    NGINX -->|"/ -> :3000"| WEB
    NGINX -->|"/api/, /uploads/, /socket.io/"| HTTP
    MOB -->|"HTTP JSON (10.0.2.2:4000/api/v1)"| HTTP
    HTTP --> FeatureModules
    WS --> CHAT
    FeatureModules --> SharedModules
    PRISMA --> PG
    STORAGE -->|"STORAGE_DRIVER=local"| FS
    STORAGE -->|"STORAGE_DRIVER=s3"| MINIO
    JOBS -->|"REDIS_URL reachable"| REDIS
    PAY -->|"Basic Auth + HMAC-SHA256"| RZP
```

---

## 2. NestJS Modular Monolith Breakdown (`apps/api/src`)

Global HTTP pipeline configured in `apps/api/src/main.ts` and `apps/api/src/app.setup.ts`:
- **Raw body capture**: `NestFactory.create(AppModule, { rawBody: true })` preserves raw request bytes for webhook HMAC verification.
- **Security & Validation**: `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })`, CORS allowlist (`CORS_ORIGINS`), global prefix `api/v1`, global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`), global `ThrottlerGuard` (`THROTTLE_TTL_MS=60000`, `THROTTLE_LIMIT=100`), and `AllExceptionsFilter`.
- **OpenAPI / Swagger**: Served at `/api/docs` (and `/api/docs-json`) when `SWAGGER_ENABLED=true` and `NODE_ENV !== 'production'`.

### Module Inventory (`AppModule`)

| Module | Scope | Responsibilities |
| :--- | :--- | :--- |
| **`PrismaModule`** | Global | Wraps `PrismaClient`, validates `DATABASE_URL` placeholder safety, executes `SELECT 1` readiness probes. |
| **`StorageModule`** | Global | Provides `STORAGE_ADAPTER` token bound to `LocalStorageAdapter` or `S3StorageAdapter`. |
| **`JobsModule`** | Global | Provides `JobsService` (`bookbridge-jobs` BullMQ queue + Redis worker, or inline fallback). |
| **`NotificationsModule`** | Global | Persists transactional in-app `Notification` records and exposes read/mark-read APIs. |
| **`HealthModule`** | Feature | Liveness (`GET /health`) and PostgreSQL readiness (`GET /health/ready`). |
| **`AuthModule`** | Feature | Registration, login, Argon2id hashing, JWT access/refresh tokens, refresh family reuse detection, email verification, password reset (`ConsoleVerificationAdapter`). |
| **`UsersModule`** | Feature | Private profile/preferences, saved `UserAddress` CRUD, `BlockedUser` management, public profile projection. |
| **`CollegesModule`** | Feature | College/university search, details, and admin creation. |
| **`StudentVerificationModule`** | Feature | Student email/enrollment/ID proof submission and admin review with atomic `UserProfile.collegeId` & `AdminAuditLog` updates. |
| **`BooksModule`** | Feature | `BookCategory` listing and `Book` catalog CRUD with ISBN-10/ISBN-13 checksum validation. |
| **`ListingsModule`** | Feature | Sale/Donation/Exchange listing CRUD, multi-filter discovery, `ListingImage` uploads (max 6), soft-delete, `ListingView` / recently-viewed queries. |
| **`OrdersModule`** | Feature | Purchase & donation request lifecycle (`REQUESTED` to `COMPLETED`/`CANCELLED`/`DISPUTED`), dual confirmation for donations, `TransactionHistory`. |
| **`ExchangesModule`** | Feature | Book-for-book exchange proposals, automatic listing reservation on accept, dual confirmation, `TransactionHistory`. |
| **`PaymentsModule`** | Feature | Payment initiation with idempotency keys, signature verification, webhook ingestion, partial/full refunds via `PaymentGatewayAdapter`. |
| **`ConversationsModule`** | Feature | Listing-scoped 1:1 conversations, participant/block enforcement, read receipts (`lastReadAt`, `readAt`), and `ChatGateway`. |
| **`WishlistModule`** | Feature | User `Wishlist` and `WishlistItem` add/remove/list operations. |
| **`ReviewsModule`** | Feature | Post-completion order ratings (1–5) & comments with aggregate average computation. |
| **`ReportsModule`** | Feature | User-submitted abuse/dispute reports on listings, users, messages, or orders. |
| **`AdminModule`** | Feature | Moderation overview, report/listing moderation, `SUPER_ADMIN` user suspend/activate, `AdminAuditLog`. |
| **`AnalyticsModule`** | Feature | User dashboard counters (`GET /me/dashboard`) and live platform analytics (`GET /admin/analytics`). |

---

## 3. PostgreSQL Relational Data Model (34 Models, 16 Enums)

Defined in `apps/api/prisma/schema.prisma` and managed via Prisma migrations (`apps/api/prisma/migrations/`):

1. **Authentication & Users (9 models)**:
   - `User` (UUID PK, `UserRole[]`, `UserStatus`, soft delete `deletedAt`)
   - `UserProfile` (1:1 with `User`, optional `collegeId` -> `College`)
   - `UserPreference` (1:1 with `User`, language, interests, notification toggles)
   - `UserAddress` (1:N private delivery/pickup addresses)
   - `College` (verified institutions, optional unique email domain)
   - `StudentVerification` (N:1 `User`, `College`, reviewer `User`; `StudentVerificationStatus`)
   - `RefreshToken` (`familyId`, `tokenHash`, `revokedAt`, `replacedByTokenId` for rotation)
   - `VerificationToken` (SHA-256 `tokenHash`, `expiresAt`, `usedAt`)
   - `PasswordResetToken` (SHA-256 `tokenHash`, `expiresAt`, `usedAt`)
2. **Books & Marketplace (5 models)**:
   - `BookCategory`, `Book`, `Listing` (`ListingType`, `BookCondition`, `ListingStatus`, optional `bookId`/`categoryId`/`collegeId`), `ListingImage` (max 6 per listing enforced in service), `ListingView`.
3. **Marketplace Transactions (6 models)**:
   - `Order` (`OrderType`, `OrderStatus`, `FulfilmentMethod`, `buyerConfirmedAt`, `sellerConfirmedAt`)
   - `OrderItem`, `PurchaseRequest` (1:1 with `Order`), `DonationRequest` (1:1 with `Order`)
   - `ExchangeProposal` (`ExchangeProposalStatus`, `proposerConfirmed`, `ownerConfirmed`)
   - `TransactionHistory` (immutable audit trail for `Order` and `ExchangeProposal` transitions)
4. **Communication (4 models)**:
   - `Conversation` (linked to `Listing`), `ConversationParticipant` (unique `[conversationId, userId]`, `lastReadAt`), `Message` (`readAt`), `MessageAttachment`.
5. **Social Features (4 models)**:
   - `Wishlist`, `WishlistItem` (unique `[wishlistId, listingId]`), `Review` (unique `[reviewerId, orderId]`), `Notification` (`NotificationType`, JSON `payload`, `readAt`).
6. **Trust & Moderation (3 models)**:
   - `Report` (`ReportTargetType`, `ReportStatus`), `BlockedUser` (unique `[blockerId, blockedId]`), `AdminAuditLog`.
7. **Payments, Refunds & Webhooks (3 models)**:
   - `PaymentTransaction` (`PaymentProvider`, `PaymentStatus`, unique `idempotencyKey`, `providerOrderId`, `providerPaymentId`), `PaymentRefund` (`RefundStatus`), `WebhookEvent` (unique `eventId`, `signatureValid`, `processedAt`).

---

## 4. Core Infrastructure Adapters & Gateways

### 4.1 `StorageAdapter` (`local` vs `s3`/MinIO)
- **Interface**: `apps/api/src/common/storage/storage.adapter.ts` (`saveImage`, `deleteFile`).
- **Validation (`storage.utils.ts`)**: `validateAndDetectImage()` enforces non-empty buffers, `MAX_IMAGE_SIZE_BYTES` (default 5 MB), magic-byte signatures for **JPEG** (`FF D8 FF`), **PNG** (`89 50 4E 47 0D 0A 1A 0A`), and **WebP** (`RIFF....WEBP`), and sanitizes folder names (`[^a-zA-Z0-9_-]`).
- **`LocalStorageAdapter` (`STORAGE_DRIVER=local`, default)**: Writes UUID-named files under `LOCAL_UPLOAD_DIR` (`./uploads` locally, `/app/apps/api/uploads` in Docker), verifies path containment (`targetPath.startsWith(baseDir + path.sep)`), and serves files statically via `app.use('/uploads', express.static(uploadDir))`.
- **`S3StorageAdapter` (`STORAGE_DRIVER=s3`)**: Uses `@aws-sdk/client-s3` (`PutObjectCommand`, `DeleteObjectCommand`, `forcePathStyle: true`) targeting `S3_ENDPOINT` (e.g., `http://minio:9000` in Docker). Throws `503 ServiceUnavailableException` if credentials are not configured.

### 4.2 `JobsService` (`BullMQ` + Redis vs Inline Fallback)
- Implemented in `apps/api/src/jobs/jobs.service.ts` on queue `bookbridge-jobs`.
- Supported job payload types: `'notification.dispatch' | 'listing.index' | 'verification.cleanup'`.
- **Redis Mode (`bullmq`)**: When `REDIS_URL` is configured and `IORedis` connects successfully, creates a BullMQ `Queue` and `Worker` with `attempts: 3` and exponential backoff (`1000ms`).
- **Fallback Mode (`inline`)**: When `REDIS_URL` is unset or Redis connection fails at startup, cleans up Redis handles and `enqueue()` logs and resolves in `{ queued: true, mode: 'inline' }` so API startup is never blocked in local development.

### 4.3 WebSocket `ChatGateway` (`/chat`)
- Implemented in `apps/api/src/conversations/chat.gateway.ts` using `@nestjs/platform-socket.io` on namespace `/chat`.
- **Authentication**: `handleConnection` extracts JWT from `handshake.auth.token` or `Authorization: Bearer ...`, verifies it using `JWT_ACCESS_SECRET` (`payload.type === 'access'`), and stores `client.data.userId`; invalid connections are disconnected immediately.
- **Events**:
  - `conversation:join` `{ conversationId }` → validates participant membership via `ConversationsService.getMessages()` and joins Socket.IO room `conversationId`.
  - `message:send` `{ conversationId, messageText }` → persists via `ConversationsService.sendMessage()` (enforcing participant & block checks) and broadcasts `message:new` to room `conversationId`.
  - `conversation:read` `{ conversationId }` → updates `lastReadAt` & `readAt` via `ConversationsService.markRead()` and broadcasts `conversation:read` to room `conversationId`.

### 4.4 `PaymentGatewayAdapter` (`RazorpayGatewayAdapter`)
- Implemented in `apps/api/src/payments/adapters/payment-gateway.adapter.ts`.
- **Fail-Closed Design**: Never fabricates orders, payment signatures, or refunds. When `RAZORPAY_KEY_ID` or `RAZORPAY_KEY_SECRET` are absent, `createGatewayOrder` and `createRefund` throw `503 ServiceUnavailableException`.
- **Gateway Calls**: Calls Razorpay REST API (`https://api.razorpay.com/v1/orders` and `/v1/payments/:id/refund`) using HTTP Basic Auth, converting INR amounts to paise (`amountInr * 100`).
- **Verification**: Verifies checkout signatures (`HMAC-SHA256(keySecret, "${providerOrderId}|${providerPaymentId}")`) and webhook payloads (`HMAC-SHA256(webhookSecret, rawBody)`) via `crypto.timingSafeEqual`.

---

## 5. Client Applications & Connectivity

### 5.1 Next.js Web Client (`apps/web`)
- Built with **Next.js 16.5.3** (App Router), React 19, and Tailwind CSS.
- `apps/web/src/lib/api-client.ts` targets `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:4000/api/v1`) and resolves `/uploads/...` images against `NEXT_PUBLIC_API_ORIGIN` (default `http://localhost:4000`).
- Stores `bb_access_token` and `bb_refresh_token` in browser `localStorage`, injects `Authorization: Bearer` headers, and deduplicates concurrent `401` refresh calls via a shared `refreshPromise`.
- In Docker Compose (`infra/nginx/default.conf`), Next.js is built with `NEXT_PUBLIC_API_BASE_URL=http://localhost/api/v1` and `NEXT_PUBLIC_API_ORIGIN=http://localhost` so browser requests route through Nginx.

### 5.2 Flutter Android Client (`apps/mobile`)
- Built with **Flutter**, **Riverpod** (`flutter_riverpod`), **GoRouter** (`go_router`), and `http`.
- **Android Emulator Connectivity**: `apps/mobile/lib/core/config/app_config.dart` defines:
  ```dart
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:4000/api/v1',
  );
  ```
  Inside the Android emulator (`bookbridge_pixel_7`, API 35), `10.0.2.2` routes to the host machine's `127.0.0.1:4000` where the NestJS API listens (`AndroidManifest.xml` declares `android.permission.INTERNET`). For physical Android devices or remote environments, override with `--dart-define=API_BASE_URL=https://yourdomain.com/api/v1`.
