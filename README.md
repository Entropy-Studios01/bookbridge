# BOOKBRIDGE

Book marketplace, donation, and exchange platform (Android + Web + Shared NestJS API).

## Monorepo Structure

```text
bookbridge/
├── apps/
│   ├── api/          # NestJS + TypeScript + Prisma REST API (Stage A)
│   ├── web/          # Next.js App Router + TypeScript web app (Stage B)
│   └── mobile/       # Flutter + Riverpod + GoRouter Android app (Stage D)
├── docs/
│   └── SUPABASE_SETUP.md
├── packages/         # Shared contracts/types (added as needed)
├── .env.example
└── package.json
```

## Quick Start (Phase 0 — Backend Foundation)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   - Copy `apps/api/.env.example` to `apps/api/.env`
   - Follow [docs/SUPABASE_SETUP.md](./docs/SUPABASE_SETUP.md) to set `DATABASE_URL` and `DIRECT_URL`.
3. Generate Prisma client:
   ```bash
   npm run prisma:generate
   ```
4. Run the API in development mode:
   ```bash
   npm run dev:api
   ```
5. Verify endpoints:
   - Health (liveness): `GET http://localhost:4000/api/v1/health`
   - Health (readiness / DB check): `GET http://localhost:4000/api/v1/health/ready`
   - Swagger UI (dev): `http://localhost:4000/api/docs`

## Testing & Quality

```bash
npm run lint:api
npm run build:api
npm run test:api
npm run test:api:e2e
```
