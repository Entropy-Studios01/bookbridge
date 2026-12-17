# BOOKBRIDGE — REST & WebSocket API Documentation

All REST endpoints are prefixed with `/api/v1` (configurable via `API_PREFIX`) and validated globally with `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`).

- **Base URL (Local Dev)**: `http://localhost:4000/api/v1`
- **Base URL (Android Emulator)**: `http://10.0.2.2:4000/api/v1`
- **Swagger / OpenAPI UI**: `http://localhost:4000/api/docs` (OpenAPI JSON at `/api/docs-json`) — active when `SWAGGER_ENABLED=true` and `NODE_ENV !== 'production'`.
- **Authentication**: Bearer JWT (`Authorization: Bearer <accessToken>`).
- **Rate Limiting**: Global `ThrottlerGuard` defaults to `100` requests per `60000` ms (`THROTTLE_LIMIT` / `THROTTLE_TTL_MS`), with tighter per-route `@Throttle` overrides noted below.
- **Standard Error Payload (`AllExceptionsFilter`)**:
  ```json
  {
    "statusCode": 400,
    "error": "Bad Request",
    "message": "Validation error or message",
    "path": "/api/v1/...",
    "timestamp": "2026-12-17T07:00:00.000Z"
  }
  ```

---

## 1. Health (`HealthController`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Liveness probe returning `{ status: "ok", service: "bookbridge-api", environment, timestamp, uptimeSeconds }`. |
| `GET` | `/api/v1/health/ready` | Public | Readiness probe running `SELECT 1` against PostgreSQL. Returns `200` (`status: "ready"`) or `503` (`status: "not_ready"`). |

---

## 2. Authentication (`AuthController`)

| Method | Path | Auth / Throttle | Request Body / Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public · `10/min` | `{ name, email, password (8–72 chars, letter+number), phone?, preferredLanguage?, city?, state? }` → `201` `{ accessToken, refreshToken, user }`. Assigns default roles `[BUYER, SELLER, DONOR, RECEIVER]` and creates profile, preference, wishlist, and verification token. |
| `POST` | `/api/v1/auth/login` | Public · `15/min` | `{ email, password }` → `200` `{ accessToken, refreshToken, user }`. Rejects inactive/deleted users and invalid passwords (`401`). |
| `POST` | `/api/v1/auth/refresh` | Public · `30/min` | `{ refreshToken }` → `200` rotated `{ accessToken, refreshToken, user }`. Revokes entire `familyId` on reuse detection (`401`). |
| `POST` | `/api/v1/auth/logout` | JWT | `{ refreshToken }` → `200` `{ message }`. Revokes matching active refresh token and clears `bb_refresh_token` cookie. |
| `POST` | `/api/v1/auth/logout-all` | JWT | No body → `200` `{ message }`. Revokes all active refresh token sessions for current user. |
| `POST` | `/api/v1/auth/verify/request` | JWT · `5/min` | No body → `200` `{ message }`. Generates a fresh 6-digit email verification code (15 min TTL). |
| `POST` | `/api/v1/auth/verify` | Public · `10/min` | `{ email, code (6 chars) }` → `200` `{ message }`. Marks `emailVerifiedAt`. |
| `POST` | `/api/v1/auth/forgot-password` | Public · `5/min` | `{ email }` → `200` uniform anti-enumeration `{ message }`. |
| `POST` | `/api/v1/auth/reset-password` | Public · `5/min` | `{ email, code (6 chars), newPassword }` → `200` `{ message }`. Updates Argon2id hash and revokes all active refresh tokens. |
| `POST` | `/api/v1/auth/phone/otp/request` | JWT · `3/min` | `{ phone }` → `200` `{ message }`. Enforces resend cooldown (`60s`), hashes OTP with SHA-256, and dispatches via `SMS_PROVIDER` (`503` when disabled). |
| `POST` | `/api/v1/auth/phone/otp/verify` | JWT · `5/min` | `{ phone, otp (6 digits) }` → `200` `{ message }`. Enforces expiry and max attempt limits, setting `phoneVerifiedAt`. |

---

## 3. Users, Addresses & Blocks (`UsersController`)

| Method | Path | Auth | Description & Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/me/profile` | JWT | Returns `PrivateUserProfileDto` (`id, name, bio, email, phone, avatarUrl, preferredLanguage, interests, city, state, roles, emailVerified, phoneVerified, createdAt`). |
| `PATCH` | `/api/v1/me/profile` | JWT | Updates `name?, bio?, preferredLanguage?, interests? (max 20), city?, state?, avatarUrl? (http/https), emailNotifications?, inAppNotifications?`. |
| `GET` | `/api/v1/me/addresses` | JWT | Lists authenticated user's private saved addresses ordered by default & newest. |
| `POST` | `/api/v1/me/addresses` | JWT | Creates private address `{ label?, line1, line2?, city, state, postalCode, isDefault? }`. Unsets prior default when `isDefault: true`. |
| `DELETE` | `/api/v1/me/addresses/:id` | JWT | Deletes own address (`ParseUUIDPipe`) → `{ message: "Address removed" }`. |
| `POST` | `/api/v1/users/:id/block` | JWT | Blocks target user from initiating or continuing chat (`400` if self-block, `404` if target missing). |
| `DELETE` | `/api/v1/users/:id/block` | JWT | Unblocks target user → `{ message: "User unblocked" }`. |
| `GET` | `/api/v1/users/:id` | Public | Returns `PublicUserProfileDto` (`id, name, bio, avatarUrl, city, state, emailVerified, memberSince`). Never exposes email, phone, or addresses. |

---

## 4. Colleges (`CollegesController`)

| Method | Path | Auth / Role | Description & Query / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/colleges` | Public | Query: `q?, city?, state?, page=1, limit=20 (max 50)`. Searches `name`, `shortName`, `city`, `state`, `domain`. Returns `{ items, total, page, limit }`. |
| `GET` | `/api/v1/colleges/:id` | Public | Returns `CollegeResponseDto` by UUID (`404` if not found). |
| `POST` | `/api/v1/colleges` | JWT · `ADMIN` / `SUPER_ADMIN` | Body: `{ name, shortName?, city, state, domain?, verified? }`. Rejects duplicate name or domain (`409`). |

---

## 5. Student Verification (`StudentVerificationController`)

All routes require `JwtAuthGuard`.

| Method | Path | Role | Description & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/me/student-verification` | Any authenticated user | `multipart/form-data` (`file` max 5 MB JPEG/PNG/WebP, `collegeId?`, `studentEmail?`, `enrollmentNumber?`). Requires at least one proof and rejects if a `PENDING` request already exists (`400`). |
| `GET` | `/api/v1/me/student-verification` | Any authenticated user | Lists current user's verification requests newest first, including `college` summary. |
| `GET` | `/api/v1/student-verifications/:id/document` | Verification Owner / `ADMIN` / `SUPER_ADMIN` | Securely streams the private verification ID document (`403` for unrelated users). |
| `GET` | `/api/v1/admin/student-verifications` | `ADMIN` / `SUPER_ADMIN` | Lists all `PENDING` requests with user profile and college details. |
| `PATCH` | `/api/v1/admin/student-verifications/:id` | `ADMIN` / `SUPER_ADMIN` | Body: `{ status: "APPROVED" | "REJECTED", reviewNote? }`. Transactionally updates status, sets `UserProfile.collegeId` on approval (if `collegeId` present), and creates an `AdminAuditLog`. |

---

## 6. Books & Categories (`BooksController`)

| Method | Path | Auth | Description & Query / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/categories` | Public | Lists all `BookCategory` entries ordered by `sortOrder` asc, `name` asc. |
| `GET` | `/api/v1/books` | Public | Query: `q?, isbn?, subject?, language?, page=1, limit=20 (max 50)`. Returns paginated `Book` catalog items. |
| `GET` | `/api/v1/books/isbn/:isbn` | Public | Validates ISBN-10/13 checksum and looks up metadata in local `Book` catalog first, then Open Library (`LOCAL_CATALOG \| OPEN_LIBRARY \| NOT_FOUND`). |
| `GET` | `/api/v1/books/:id` | Public | Returns a single `Book` by UUID. |
| `POST` | `/api/v1/books` | JWT | Body: `{ title, author, publisher?, isbn?, edition?, language?, subject, courseOrExam?, publicationYear?, categoryId? }`. Validates ISBN-10/ISBN-13 checksum and deduplicates by normalized ISBN. |
| `PATCH` | `/api/v1/books/:id` | JWT · `ADMIN` / `SUPER_ADMIN` | Partial update of book catalog entry (`UpdateBookDto`). |

---

## 7. Listings, Views & Images (`ListingsController`)

| Method | Path | Auth / Throttle | Description & Query / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/listings` | Public | Query: `q?, listingType? (SALE|DONATION|EXCHANGE), condition? (LIKE_NEW|VERY_GOOD|GOOD|ACCEPTABLE), language?, subject?, courseOrExam?, city?, state?, collegeId?, minPrice?, maxPrice?, sort? (newest|price_asc|price_desc), pickupOnly?, page=1, limit=20 (max 50)`. Only returns `AVAILABLE`, non-deleted listings. |
| `GET` | `/api/v1/listings/recommendations` | Optional JWT | Returns personalized recommendations using `UserPreference.interests`, `UserProfile.collegeId`, wishlist, and recent views, with fallback to available listings. |
| `POST` | `/api/v1/listings/suggest-metadata` | JWT | Suggests subject, course/exam, condition checklist, and real comparable price range (`min/median/max/sampleSize`) from live PostgreSQL listings. |
| `GET` | `/api/v1/listings/:id` | Optional JWT | Returns listing detail (`ListingResponseDto`) excluding `REMOVED` or deleted listings. Logs an entry in `listing_views` (with `viewerUserId` when authenticated). |
| `GET` | `/api/v1/me/listings` | JWT | Lists all non-deleted listings owned by authenticated user. |
| `GET` | `/api/v1/me/recently-viewed` | JWT | Returns up to 12 deduplicated `AVAILABLE` listings from `listing_views` for the authenticated user. |
| `POST` | `/api/v1/listings` | JWT · `20/min` | Creates `SALE`, `DONATION`, or `EXCHANGE` listing (`CreateListingDto`). Enforces `priceInr >= 0` for `SALE` and `priceInr = null` for `DONATION`/`EXCHANGE`. |
| `PATCH` | `/api/v1/listings/:id` | JWT (Owner / Admin) | Updates listing (`UpdateListingDto`; rejects `status: REMOVED` with `400`). |
| `DELETE` | `/api/v1/listings/:id` | JWT (Owner / Admin) | Soft-deletes listing (`status = REMOVED`, sets `deletedAt`) → `{ message }`. |
| `POST` | `/api/v1/listings/:id/images` | JWT (Owner / Admin) | `multipart/form-data` field `file` (JPEG/PNG/WebP magic bytes, max 5 MB, max 6 images per listing). |
| `DELETE` | `/api/v1/listings/:id/images/:imageId` | JWT (Owner / Admin) | Deletes `ListingImage` record and removes file from `StorageAdapter`. |

---

## 8. Orders & Requests (`OrdersController`)

All routes require `JwtAuthGuard`.

| Method | Path | Description & Rules |
| :--- | :--- | :--- |
| `POST` | `/api/v1/listings/:id/requests` | Creates a `PURCHASE` or `DONATION` `Order` (`{ fulfilmentMethod?: PICKUP|SHIPPING, note?, offeredPriceInr? }`). Rejects own listings, `EXCHANGE` listings, disabled fulfilment methods, or duplicate active requests. |
| `GET` | `/api/v1/me/requests` | Lists outgoing orders/requests initiated by the current user (`buyerId`). |
| `GET` | `/api/v1/me/incoming-requests` | Lists incoming orders/requests received by the listing owner (`sellerId`). |
| `PATCH` | `/api/v1/requests/:id/status` | Transitions `OrderStatus` (`{ status, note? }`). Owner-only for `ACCEPTED`, `CONFIRMED`, `READY_FOR_PICKUP`, `SHIPPED`. `DONATION` orders require both donor and receiver confirmation to reach `COMPLETED`. Records `TransactionHistory` and notifies counterparty. |

---

## 9. Exchanges (`ExchangesController`)

All routes require `JwtAuthGuard`.

| Method | Path | Description & Rules |
| :--- | :--- | :--- |
| `POST` | `/api/v1/listings/:id/exchange-proposals` | Body: `{ offeredListingId (UUID), message? }`. Verifies target is `AVAILABLE` `EXCHANGE` (not owned by proposer) and `offeredListingId` is `AVAILABLE` and owned by proposer. |
| `GET` | `/api/v1/me/exchange-proposals` | Lists proposals where current user is proposer or target listing owner. |
| `PATCH` | `/api/v1/exchange-proposals/:id/status` | Body: `{ status: ExchangeProposalStatus }`. Target owner can `ACCEPTED`/`DECLINED`; proposer can `CANCELLED`. `ACCEPTED` reserves both listings (`RESERVED`); `COMPLETED` requires both `proposerConfirmed` and `ownerConfirmed`. |

---

## 10. Payments, Webhooks & Refunds (`PaymentsController`)

| Method | Path | Auth | Description & Headers / Body |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/payments/orders/:orderId/initiate` | JWT (Buyer) | Optional header `idempotency-key` or body `{ idempotencyKey? }`. Validates `PURCHASE` order in `REQUESTED`/`ACCEPTED` state, creates Razorpay order (returns `503` if gateway unconfigured). |
| `POST` | `/api/v1/payments/verify` | JWT (Payer) | `200` · Body: `{ orderId, providerOrderId, providerPaymentId, signature }`. Verifies HMAC-SHA256 signature; marks `PaymentTransaction` `CAPTURED` and `Order` `CONFIRMED`. |
| `POST` | `/api/v1/payments/webhooks/razorpay` | Public (HMAC) | `200` · Header: `x-razorpay-signature`. Verifies HMAC-SHA256 over `req.rawBody` (`401` on invalid signature). Deduplicates via `WebhookEvent.eventId`. Handles `payment.captured`, `payment.failed`, `refund.processed`. |
| `POST` | `/api/v1/payments/:id/refund` | JWT (Seller / Admin) | Body: `{ amountInr?, reason (3–300 chars) }`. Creates partial or full refund for `CAPTURED` payment via Razorpay API. |
| `GET` | `/api/v1/me/payments` | JWT | Lists current user's `PaymentTransaction` records with nested `refunds` and `order` summary. |

---

## 11. Conversations, Read Receipts & WebSocket `/chat` (`ConversationsController`, `ChatGateway`)

### 11.1 REST Endpoints (JWT Required)

| Method | Path | Throttle | Description & Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/conversations` | Default | Lists conversations for current user with listing summary, participant names/avatars, and latest message. |
| `POST` | `/api/v1/conversations` | Default | Body: `{ listingId }`. Starts or returns existing 1:1 conversation with listing owner (enforces non-self and bidirectional `BlockedUser` check). |
| `GET` | `/api/v1/conversations/:id/messages` | Default | Lists up to 100 messages (ascending) with attachments; participants only (`403` otherwise). |
| `POST` | `/api/v1/conversations/:id/messages` | `30/min` | Body: `{ messageText (1–2000 chars) }`. Enforces participant & block checks, updates `conversation.updatedAt`, notifies other participant. |
| `PATCH` | `/api/v1/conversations/:id/read` | Default | Updates `ConversationParticipant.lastReadAt` and unread incoming `Message.readAt` → `{ readAt }`. |

### 11.2 WebSocket Gateway (Socket.IO Namespace `/chat`)
- **Handshake Auth**: Supply JWT access token in `socket.handshake.auth.token` (or `Authorization: Bearer <token>` header). Unauthenticated or non-`access` tokens are disconnected immediately.
- **Client → Server Events**:
  - `conversation:join` `{ conversationId: string }` → verifies participant membership and joins room `conversationId`; returns `{ joined: conversationId }`.
  - `message:send` `{ conversationId: string, messageText: string }` → persists message via `ConversationsService.sendMessage`, broadcasts `message:new` to room `conversationId`, and returns created message.
  - `conversation:read` `{ conversationId: string }` → marks read via `ConversationsService.markRead`, broadcasts `conversation:read` `{ conversationId, userId, readAt }` to room `conversationId`.
- **Server → Room Events**:
  - `message:new` (persisted `Message` object)
  - `conversation:read` (`{ conversationId, userId, readAt }`)

---

## 12. Wishlist (`WishlistController`)

All routes require `JwtAuthGuard`.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/me/wishlist` | Lists saved wishlist items with listing summary, first image, and public owner info. |
| `POST` | `/api/v1/me/wishlist/:listingId` | Upserts listing into current user's wishlist (`404` if listing deleted/removed). |
| `DELETE` | `/api/v1/me/wishlist/:listingId` | Removes listing from wishlist → `{ message: "Removed from wishlist" }`. |

---

## 13. Reviews (`ReviewsController`)

| Method | Path | Auth | Description & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/reviews` | JWT | Body: `{ orderRequestId (UUID), rating (1–5), comment? }`. Requires `OrderStatus.COMPLETED` and participant membership; prevents duplicate `(reviewerId, orderId)`. |
| `GET` | `/api/v1/users/:id/reviews` | Public | Returns `{ averageRating, totalReviews, items }` (up to 50 newest reviews). |

---

## 14. Notifications (`NotificationsController`)

All routes require `JwtAuthGuard`.

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/me/notifications` | Lists recent notifications (`?unreadOnly=true`, `?limit=50`, max 100) for current user. |
| `GET` | `/api/v1/me/notifications/unread-count` | Returns `{ unreadCount: number }` for current user. |
| `PATCH` | `/api/v1/me/notifications/:id/read` | Marks owned notification as read (`404` if not owned/found). |
| `POST` | `/api/v1/me/notifications/read-all` | Marks all unread notifications for current user as read → `{ updated: number }`. |

---

## 15. Reports (`ReportsController`)

| Method | Path | Auth / Throttle | Description & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/reports` | JWT · `10/min` | Body: `{ targetType (LISTING|USER|MESSAGE|ORDER), targetId (UUID), reason (3–120 chars), details? (max 2000) }`. |

---

## 16. Admin & Analytics (`AdminController`, `AnalyticsController`)

All `/admin/*` endpoints require `JwtAuthGuard` + `RolesGuard` (`ADMIN` or `SUPER_ADMIN`, except user status moderation which requires `SUPER_ADMIN`).

| Method | Path | Auth / Role | Description & Query / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/me/dashboard` | JWT | Returns `MyDashboardSummary`: `{ myActiveListings, totalListingViews, incomingOrdersPending, outgoingOrdersActive, unreadNotifications, wishlistCount, activeConversations }`. |
| `GET` | `/api/v1/admin/overview` | JWT · `ADMIN` / `SUPER_ADMIN` | Returns `{ activeUsers, availableListings, openReports, totalOrders }`. |
| `GET` | `/api/v1/admin/analytics` | JWT · `ADMIN` / `SUPER_ADMIN` | Returns `PlatformAnalytics` (active/verified/student-verified users, listings by type/condition, orders by status, captured revenue INR, exchanges, moderation & college counts). |
| `GET` | `/api/v1/admin/reports` | JWT · `ADMIN` / `SUPER_ADMIN` | Optional `?status=OPEN|UNDER_REVIEW|RESOLVED|DISMISSED`. Lists up to 100 reports with reporter info. |
| `PATCH` | `/api/v1/admin/reports/:id` | JWT · `ADMIN` / `SUPER_ADMIN` | Body: `{ status: ReportStatus, notes? }`. Updates report & writes `AdminAuditLog` (`REPORT_<STATUS>`). |
| `PATCH` | `/api/v1/admin/listings/:id/status` | JWT · `ADMIN` / `SUPER_ADMIN` | Body: `{ status: ListingStatus, notes? }`. Updates listing (sets `deletedAt` if `REMOVED`) & writes `AdminAuditLog` (`LISTING_<STATUS>`). |
| `PATCH` | `/api/v1/admin/users/:id/status` | JWT · `SUPER_ADMIN` | Body: `{ status: ACTIVE|SUSPENDED, notes? }`. Updates user status & writes `AdminAuditLog` (`USER_<STATUS>`). |
| `GET` | `/api/v1/admin/audit-logs` | JWT · `ADMIN` / `SUPER_ADMIN` | Lists up to 100 newest `AdminAuditLog` entries with actor name and roles. |
