# BOOKBRIDGE

Book marketplace, donation, and exchange platform (Android + Web + Self-Hosted NestJS API & PostgreSQL).

## Monorepo Structure

```text
bookbridge/
├── apps/
│   ├── api/          # NestJS + TypeScript + Prisma + PostgreSQL REST API
│   ├── web/          # Next.js App Router + TypeScript web app
│   └── mobile/       # Flutter + Riverpod + GoRouter Android app
├── docs/
│   ├── ANDROID_EMULATOR_SETUP.md
│   ├── DATABASE_SETUP.md
│   └── DATABASE_BACKUP_RESTORE.md
├── packages/         # Shared contracts/types (added as needed)
├── .env.example
└── package.json
```

## Quick Start

### 1. Backend API & PostgreSQL (`apps/api`)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure local PostgreSQL (see [docs/DATABASE_SETUP.md](./docs/DATABASE_SETUP.md)):
   - Copy `apps/api/.env.example` to `apps/api/.env`
   - Set `DATABASE_URL` pointing to `localhost:5432/bookbridge`, plus strong `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
3. Generate Prisma client & run migrations:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate:dev
   ```
4. Run the API in development mode:
   ```bash
   npm run dev:api
   ```
5. Verify endpoints:
   - Health (liveness): `GET http://localhost:4000/api/v1/health`
   - Health (readiness / DB check): `GET http://localhost:4000/api/v1/health/ready`
   - Swagger UI (dev): `http://localhost:4000/api/docs`

### 2. Web Application (`apps/web`)
```bash
npm run dev:web
```

### 3. Flutter Android App (`apps/mobile`)
See [docs/ANDROID_EMULATOR_SETUP.md](./docs/ANDROID_EMULATOR_SETUP.md) and [apps/mobile/README.md](./apps/mobile/README.md).

## Testing & Quality

```bash
npm --workspace=apps/api run lint:check
npm run build:api
npm run test:api
npm run test:api:e2e
npm run lint:web
npm run typecheck:web
npm run build:web
```
