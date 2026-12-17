# BOOKBRIDGE Self-Hosted VPS Deployment Guide

This guide describes how to deploy **BOOKBRIDGE** (`apps/api`, `apps/web`, PostgreSQL 17, Redis 7, MinIO, and Nginx) on an Ubuntu VPS using Docker Compose.

---

## 1. Architecture & Implemented Security Controls

### Container Topology (`docker-compose.yml`)
- **`nginx` (`nginx:1.27-alpine`)**: Public entrypoint on ports `80` and `443`. Enforces security headers, `client_max_body_size 10M`, and proxies:
  - `/` → `web:3000` (Next.js web frontend)
  - `/api/` → `api:4000` (NestJS REST API under `/api/v1`)
  - `/uploads/` → `api:4000` (uploaded images served by NestJS `LocalStorageAdapter`)
  - `/socket.io/` → `api:4000` (WebSocket `Upgrade` / `Connection` headers)
- **`web` (`apps/web/Dockerfile`)**: Multi-stage Node 22 Alpine build running as non-root `node` user on internal port `3000`.
- **`api` (`apps/api/Dockerfile`)**: Multi-stage Node 22 Alpine build running as non-root `node` user on internal port `4000`, storing local uploads in the `uploads_data` volume (or MinIO when `STORAGE_DRIVER=s3`).
- **`postgres` (`postgres:17-alpine`)**: Internal-only database (`pg_data` volume), no public port exposure.
- **`redis` (`redis:7-alpine`)**: Internal-only password-protected Redis (`redis_data` volume), provisioned for BullMQ background jobs and Redis caching (`bullmq`, `ioredis`).
- **`minio` (`minio/minio:latest`)**: S3-compatible object storage (`minio_data` volume), bound to `127.0.0.1:9000` (API) and `127.0.0.1:9001` (console). `StorageModule` (`apps/api/src/common/storage/storage.module.ts`) supports both `STORAGE_DRIVER=local` (`LocalStorageAdapter`) and `STORAGE_DRIVER=s3` (`S3StorageAdapter`).

### Application Controls Verified in Source
- **Environment validation (`apps/api/src/config/env.validation.ts`)**: In `production` or `staging`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` must each be at least 32 characters or the API refuses to boot.
- **WebSocket Gateway (`apps/api/src/conversations/chat.gateway.ts`)**: Socket.IO gateway on namespace `/chat` authenticating connections with JWT access tokens, proxied over `/socket.io/`.
- **HTTP & Input Hardening (`apps/api/src/app.setup.ts`)**:
  - `helmet` security headers (`crossOriginResourcePolicy: { policy: 'cross-origin' }`)
  - Strict CORS allowlist via `CORS_ORIGINS` (`credentials: true`)
  - Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`)
  - Swagger (`/api/docs`) is automatically disabled when `NODE_ENV=production`.
- **Rate Limiting (`apps/api/src/app.module.ts`)**: Global `ThrottlerGuard` (`THROTTLE_TTL_MS=60000`, `THROTTLE_LIMIT=100`).
- **Health Probes (`apps/api/src/health/health.controller.ts`)**:
  - `GET /api/v1/health` — liveness check
  - `GET /api/v1/health/ready` — readiness check verifying PostgreSQL connectivity (`200` when `ready`, `503` when `not_ready`)

---

## 2. Ubuntu VPS Preparation

Tested on Ubuntu 22.04 LTS / 24.04 LTS. Run initial provisioning as `root` or a `sudo` user.

### 2.1 Update OS & Install Docker Engine + Compose Plugin
```bash
sudo apt-get update && sudo apt-get upgrade -y
sudo apt-get install -y ca-certificates curl gnupg ufw certbot

sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
newgrp docker
```

### 2.2 Configure UFW Firewall (Lock Down `5432`, `6379`, `9000`, `9001`)
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing

sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Explicitly deny database, Redis, and MinIO ports on public interfaces
sudo ufw deny 5432/tcp
sudo ufw deny 6379/tcp
sudo ufw deny 9000/tcp
sudo ufw deny 9001/tcp

sudo ufw enable
sudo ufw status verbose
```

> **Note on Docker & UFW:** Docker modifies `iptables` directly for ports bound to `0.0.0.0`. Because `postgres` and `redis` declare **no** `ports:` in `docker-compose.yml` and `minio` binds only to `127.0.0.1`, none of those internal services are reachable from external hosts. To inspect MinIO Console from your workstation, use an SSH tunnel: `ssh -L 9001:127.0.0.1:9001 deploy@your-vps-ip`.

---

## 3. Repository & Environment Configuration

```bash
sudo mkdir -p /opt/bookbridge
sudo chown -R "$USER":"$USER" /opt/bookbridge
git clone <YOUR_REPOSITORY_URL> /opt/bookbridge
cd /opt/bookbridge
mkdir -p infra/certbot/conf infra/certbot/www backups
```

Generate strong secrets (never reuse dev passwords):
```bash
openssl rand -hex 32  # Use separate outputs for POSTGRES_PASSWORD, REDIS_PASSWORD,
                      # MINIO_ROOT_PASSWORD, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET
```

Create `/opt/bookbridge/.env` (restrict permissions with `chmod 600 .env`):
```env
# --- Application ---
NODE_ENV=production
PORT=4000
API_PREFIX=api/v1
APP_NAME=BOOKBRIDGE
APP_URL=https://yourdomain.com
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
LOG_FORMAT=json
SWAGGER_ENABLED=false

# --- Web Build-Time Public URLs (inlined by Next.js during `next build`) ---
NEXT_PUBLIC_API_BASE_URL=https://yourdomain.com/api/v1
NEXT_PUBLIC_API_ORIGIN=https://yourdomain.com

# --- PostgreSQL (used by postgres + api containers) ---
POSTGRES_DB=bookbridge
POSTGRES_USER=bookbridge_app
POSTGRES_PASSWORD=<GENERATED_STRONG_PASSWORD>

# --- Redis ---
REDIS_PASSWORD=<GENERATED_STRONG_PASSWORD>

# --- MinIO ---
MINIO_ROOT_USER=bookbridge_minio
MINIO_ROOT_PASSWORD=<GENERATED_STRONG_PASSWORD>

# --- JWT Authentication (min 32 characters each) ---
JWT_ACCESS_SECRET=<GENERATED_64_HEX_CHAR_SECRET>
JWT_REFRESH_SECRET=<GENERATED_64_HEX_CHAR_SECRET>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# --- Rate Limiting ---
THROTTLE_TTL_MS=60000
THROTTLE_LIMIT=100

# --- Storage ---
STORAGE_DRIVER=local
LOCAL_UPLOAD_DIR=/app/apps/api/uploads
MAX_IMAGE_SIZE_BYTES=5242880

# --- MinIO / S3-Compatible Storage (used when STORAGE_DRIVER=s3) ---
S3_ENDPOINT=http://minio:9000
S3_REGION=us-east-1
S3_BUCKET=bookbridge
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_PUBLIC_BASE_URL=

# --- Email (SMTP / AWS SES SMTP, optional until configured) ---
EMAIL_PROVIDER=smtp
EMAIL_FROM=BOOKBRIDGE <no-reply@yourdomain.com>
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=

# --- Payment Gateway Adapter (DEFERRED — leave blank) ---
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

```bash
chmod 600 /opt/bookbridge/.env
```

---

## 4. Build, Migrate, and Boot

1. **Build and start production stack** (Next.js bakes `NEXT_PUBLIC_*` variables during build):
   ```bash
   cd /opt/bookbridge
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
   ```
3. **Run Prisma database migrations**:
   ```bash
   docker compose exec api npx prisma migrate deploy
   ```
4. **Verify service health**:
   ```bash
   docker compose ps
   curl -fsS http://127.0.0.1/api/v1/health
   curl -fsS http://127.0.0.1/api/v1/health/ready
   ```
   Confirm `/api/v1/health/ready` returns HTTP `200` with `"status":"ready"`.

---

## 5. Enable HTTPS with Nginx + Certbot

Ensure DNS `A`/`AAAA` records for `yourdomain.com` point to your VPS IP before requesting certificates.

1. **Issue Let's Encrypt certificate via ACME webroot** (while Nginx serves port `80`):
   ```bash
   sudo certbot certonly --webroot \
     -w /opt/bookbridge/infra/certbot/www \
     --config-dir /opt/bookbridge/infra/certbot/conf \
     -d yourdomain.com -d www.yourdomain.com \
     --email admin@yourdomain.com --agree-tos --no-eff-email
   ```
2. **Enable the TLS server block in `infra/nginx/default.conf`**:
   - In the port `80` server block, replace the proxy `location` blocks with a redirect to HTTPS (keeping `/.well-known/acme-challenge/` active for renewals):
     ```nginx
     location / {
         return 301 https://$host$request_uri;
     }
     ```
   - Uncomment the `443 ssl` server block in `infra/nginx/default.conf` and replace `example.com` with `yourdomain.com`.
3. **Validate and reload Nginx**:
   ```bash
   docker compose exec nginx nginx -t
   docker compose exec nginx nginx -s reload
   ```
4. **Verify HTTPS**:
   ```bash
   curl -fsSI https://yourdomain.com/api/v1/health/ready
   ```
5. **Automate certificate renewal** (`sudo crontab -e`):
   ```cron
   15 3 * * * certbot renew --webroot -w /opt/bookbridge/infra/certbot/www --config-dir /opt/bookbridge/infra/certbot/conf --quiet && docker compose -f /opt/bookbridge/docker-compose.yml exec -T nginx nginx -s reload
   ```

---

## 6. Daily PostgreSQL Backups (`pg_dump`)

For full manual backup/restore procedures, also see [docs/DATABASE_BACKUP_RESTORE.md](./docs/DATABASE_BACKUP_RESTORE.md).

Create `/opt/bookbridge/backup-db.sh` (or run directly via cron) to dump PostgreSQL daily using the credentials from `.env`:
```bash
#!/usr/bin/env bash
set -euo pipefail

cd /opt/bookbridge
set -a
source .env
set +a

BACKUP_DIR="/opt/bookbridge/backups"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/bookbridge_${TIMESTAMP}.dump"

mkdir -p "${BACKUP_DIR}"
docker compose exec -T postgres pg_dump \
  -U "${POSTGRES_USER}" \
  -d "${POSTGRES_DB}" \
  -F c -b > "${BACKUP_FILE}"

# Keep last 14 days of local backups; copy off-server (e.g., encrypted S3/rclone)
find "${BACKUP_DIR}" -type f -name "bookbridge_*.dump" -mtime +14 -delete
```

Schedule daily at 02:00 UTC (`crontab -e`):
```cron
0 2 * * * /bin/bash /opt/bookbridge/backup-db.sh >> /var/log/bookbridge-backup.log 2>&1
```

### Restoring from a Backup
```bash
cd /opt/bookbridge
set -a && source .env && set +a
docker compose stop api
cat /opt/bookbridge/backups/bookbridge_YYYYMMDD_HHMMSS.dump | \
  docker compose exec -T postgres pg_restore \
    -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" --clean --if-exists
docker compose start api
curl -fsS https://yourdomain.com/api/v1/health/ready
```

---

## 7. Log Monitoring & Operations

### Live & Historical Container Logs
```bash
# Follow all services
docker compose logs -f --tail=100

# Inspect specific services
docker compose logs -f --tail=200 api
docker compose logs -f --tail=200 web
docker compose logs -f --tail=200 nginx
docker compose logs -f --tail=100 postgres
```

### Recommended Docker Log Rotation (`/etc/docker/daemon.json`)
Prevent container logs from exhausting VPS disk space:
```json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "20m",
    "max-file": "5"
  }
}
```
Apply with `sudo systemctl reload docker`.

### Health & Resource Checks
```bash
docker compose ps
docker stats --no-stream
curl -fsS https://yourdomain.com/api/v1/health/ready
```

---

## 8. Deployment Updates & Rollback

### Standard Zero-Guess Update Flow
1. Record the currently deployed commit before pulling changes:
   ```bash
   cd /opt/bookbridge
   git rev-parse HEAD > .last_good_commit
   ```
2. Take a pre-migration database backup:
   ```bash
   /bin/bash /opt/bookbridge/backup-db.sh
   ```
3. Pull, rebuild, migrate, and restart:
   ```bash
   git pull --ff-only origin main
   docker compose build
   docker compose up -d
   docker compose exec api npx prisma migrate deploy
   curl -fsS https://yourdomain.com/api/v1/health/ready
   ```

### Rollback Procedure
If a release fails health checks or introduces a regression:
1. Check out the previous known-good commit:
   ```bash
   cd /opt/bookbridge
   git checkout "$(cat .last_good_commit)"
   ```
2. If the failed release included a **breaking database migration**, restore the pre-deploy `pg_dump` backup first (see Section 6). If migrations were backward-compatible, skip database restore.
3. Rebuild and restart the previous version:
   ```bash
   docker compose build api web
   docker compose up -d api web nginx
   curl -fsS https://yourdomain.com/api/v1/health/ready
   ```
