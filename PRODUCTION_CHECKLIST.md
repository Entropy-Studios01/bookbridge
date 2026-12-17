# BOOKBRIDGE — Production Launch Checklist

Use this checklist before cutting over to a live production environment.

## 1. Infrastructure & Database
- [ ] Dedicated persistent PostgreSQL 17 server provisioned (not running on a developer laptop).
- [ ] `DATABASE_URL` configured with SSL/TLS (`?sslmode=require` if remote), pooling (`DATABASE_POOL_MAX`), and timeouts (`DATABASE_CONNECT_TIMEOUT_SEC`, `DATABASE_POOL_TIMEOUT_SEC`).
- [ ] All Prisma migrations applied (`npx prisma migrate deploy`) and baseline categories/colleges seeded (`npm --workspace=apps/api run prisma:seed`).
- [ ] Automated daily `pg_dump` backups scheduled (`scripts/backup-postgres.sh` / `scripts/backup-postgres.ps1`) with off-host encrypted storage and 14+ day retention.
- [ ] Backup restore tested against an isolated staging database (`scripts/restore-postgres.sh` / `scripts/restore-postgres.ps1`).
- [ ] Redis provisioned (`REDIS_URL` with password) if multi-instance BullMQ background job scaling is enabled.

## 2. Domain, HTTPS & Reverse Proxy
- [ ] DNS records configured for web domain (`example.com`) and API/WebSocket origin (`api.example.com` or `/api` + `/socket.io/` proxy).
- [ ] Let's Encrypt TLS certificates issued and HTTPS `443` server block enabled in [infra/nginx/default.conf](./infra/nginx/default.conf) with HTTP→HTTPS `301` redirect and HSTS.
- [ ] `APP_URL`, `CORS_ORIGINS`, `NEXT_PUBLIC_API_BASE_URL`, and `NEXT_PUBLIC_API_ORIGIN` set to production `https://` URLs (zero `localhost` references).
- [ ] Flutter Android release build compiled with production API URL (`--dart-define=API_BASE_URL=https://api.example.com/api/v1`).

## 3. Secrets & Security Hardening
- [ ] `NODE_ENV=production` and `SWAGGER_ENABLED=false`.
- [ ] `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` generated as independent 32+ byte cryptographically random strings.
- [ ] `COOKIE_SECURE=true` and `COOKIE_SAMESITE=lax`.
- [ ] Zero `.env` files, private keys, or credentials committed to Git.
- [ ] Storage driver configured (`STORAGE_DRIVER=s3` with private bucket or persistent volume for `LOCAL_UPLOAD_DIR`); `/uploads/verifications` remains inaccessible publicly.

## 4. Email & SMS/OTP Providers
- [ ] `EMAIL_PROVIDER=smtp` configured with production SMTP/AWS SES credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`).
- [ ] Verification email, password reset, and order/exchange notification email delivery tested against a real sandbox mailbox.
- [ ] `SMS_PROVIDER=webhook` (HTTPS endpoint + `SMS_API_KEY`) configured if Phone OTP verification is enabled, or kept `SMS_PROVIDER=disabled` so it fails closed with `503`.

## 5. Payment Integration (Deferred)
- [ ] **DEFERRED**: Razorpay credentials (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) remain intentionally blank until the dedicated Payment Phase. Unconfigured endpoints fail closed with `503`.

## 6. Post-Deploy Verification
- [ ] `GET /api/v1/health` returns `200 ok`.
- [ ] `GET /api/v1/health/ready` returns `200 ready` (`database: up`).
- [ ] Web home page (`/`), `/browse`, `/login`, `/dashboard`, and `/admin` render over HTTPS with security headers.
- [ ] Socket.IO `/chat` connects over `wss://` with valid JWT and rejects invalid tokens.
