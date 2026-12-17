# BOOKBRIDGE — Environment Variables Reference

Never commit `.env`, `.env.local`, or real secrets to Git. Use [.env.example](./.env.example), [apps/api/.env.example](./apps/api/.env.example), and [apps/web/.env.example](./apps/web/.env.example) as templates.

---

## 1. Backend API (`apps/api/.env`)

| Variable | Default (Dev) | Prod Required | Purpose |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | `development` | Yes (`production`) | Controls Swagger exposure, strict validation, and secure cookie defaults. |
| `PORT` | `4000` | Yes | HTTP & Socket.IO server listen port. |
| `API_PREFIX` | `api/v1` | Yes | Global REST API prefix. |
| `APP_URL` | `http://localhost:3000` | Yes (`https://...`) | Public web base URL used in email templates and links. |
| `CORS_ORIGINS` | `http://localhost:3000` | Yes (`https://...`) | Comma-separated allowlist for REST CORS and Socket.IO `/chat` CORS. |
| `LOG_FORMAT` | `pretty` | Recommended (`json`) | Structured request logger output format (`pretty` \| `json`). |
| `LOG_LEVEL` | `log` | Optional | Log verbosity level. |
| `SWAGGER_ENABLED` | `true` | `false` | Swagger UI `/api/docs` (forced disabled when `NODE_ENV=production`). |
| `DATABASE_URL` | Local PG URI | Yes | PostgreSQL connection string. Placeholders fail startup in `production`. |
| `DATABASE_POOL_MAX` | `10` | Recommended (`15`) | Appended to `DATABASE_URL` as `connection_limit` if unset. |
| `DATABASE_CONNECT_TIMEOUT_SEC` | `10` | Recommended | PostgreSQL connect timeout in seconds. |
| `DATABASE_POOL_TIMEOUT_SEC` | `15` | Recommended | Prisma connection pool wait timeout in seconds. |
| `JWT_ACCESS_SECRET` | Ephemeral in dev | Yes (32+ chars) | HS256 signing secret for access tokens. |
| `JWT_REFRESH_SECRET` | Ephemeral in dev | Yes (32+ chars) | HS256 signing secret for refresh tokens. |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Optional | Access token TTL. |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Optional | Refresh token TTL. |
| `COOKIE_SECURE` | `false` | `true` | Forces `Secure` flag on `bb_refresh_token` HttpOnly cookie. |
| `COOKIE_SAMESITE` | `lax` | `lax` / `strict` | SameSite cookie attribute (`lax` \| `strict` \| `none`). |
| `THROTTLE_TTL_MS` | `60000` | Optional | Global rate-limit window (ms). |
| `THROTTLE_LIMIT` | `100` | Optional | Global requests per IP per window. |
| `STORAGE_DRIVER` | `local` | `local` \| `s3` | Selects `LocalStorageAdapter` or `S3StorageAdapter`. |
| `LOCAL_UPLOAD_DIR` | `./uploads` | Optional | Directory for local uploads (`/uploads/listings` public, `verifications` private). |
| `MAX_IMAGE_SIZE_BYTES` | `5242880` | Optional | Max image upload size (5 MB default). |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BASE_URL` | Empty | When `STORAGE_DRIVER=s3` | S3/MinIO object storage connection settings. |
| `REDIS_URL` | Empty | Optional | Redis URL for BullMQ background worker; falls back inline when unset. |
| `EMAIL_PROVIDER` | `console` | `smtp` | `console` (dev safe) or `smtp` (NodeMailer SMTP / AWS SES SMTP). |
| `EMAIL_FROM` | `BOOKBRIDGE <no-reply@bookbridge.local>` | Yes | Sender address for transactional emails. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Empty | When `EMAIL_PROVIDER=smtp` | SMTP/SES transport credentials (`SMTP_HOST` required if `smtp`). |
| `SMS_PROVIDER` | `disabled` | Optional (`webhook`) | `disabled` (fails closed `503`) or `webhook` (HTTPS OTP gateway). |
| `SMS_WEBHOOK_URL`, `SMS_API_KEY` | Empty | When `SMS_PROVIDER=webhook` | HTTPS SMS provider endpoint and Bearer API key. |
| `OTP_EXPIRY_MINUTES` | `10` | Optional | Phone OTP validity window (minutes). |
| `OTP_MAX_ATTEMPTS` | `5` | Optional | Max wrong OTP attempts before locking challenge. |
| `OTP_RESEND_COOLDOWN_SECONDS` | `60` | Optional | Minimum seconds between phone OTP resend requests. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Empty | **Deferred** | Leave blank — online payment gateway integration is deferred. |

---

## 2. Web Application (`apps/web/.env.local`)

| Variable | Default (Dev) | Prod Required | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:4000/api/v1` | Yes (`https://...`) | Public REST API base URL baked into Next.js client bundle. |
| `NEXT_PUBLIC_API_ORIGIN` | `http://localhost:4000` | Yes (`https://...`) | Public API origin used for Socket.IO `/chat` and `/uploads/listings/...`. |

Never store secrets in any `NEXT_PUBLIC_*` variable.

---

## 3. Flutter Mobile App (`apps/mobile`)

Configured at compile time via `--dart-define`:
- Default (Android Emulator): `API_BASE_URL=http://10.0.2.2:4000/api/v1`
- Production Release Build:
  ```powershell
  flutter build apk --release --dart-define=API_BASE_URL=https://api.yourdomain.com/api/v1
  ```
