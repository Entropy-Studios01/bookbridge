# BOOKBRIDGE

Book marketplace, donation, and exchange platform (Android + Web + Self-Hosted NestJS API & PostgreSQL 17).

## Monorepo Structure

```text
bookbridge/
├── apps/
│   ├── api/          # NestJS + TypeScript + Prisma + PostgreSQL 17 + Socket.IO API
│   ├── web/          # Next.js 16 App Router + TypeScript web app
│   └── mobile/       # Flutter + Riverpod + GoRouter + Secure Storage + Socket.IO Android app
├── docs/
│   ├── ANDROID_EMULATOR_SETUP.md
│   ├── DATABASE_SETUP.md
│   └── DATABASE_BACKUP_RESTORE.md
├── infra/
│   └── nginx/default.conf
├── scripts/
│   ├── backup-postgres.ps1 / .sh
│   └── restore-postgres.ps1 / .sh
├── docker-compose.yml
├── docker-compose.prod.yml
└── package.json
```

## Quick Start (Windows PowerShell)

### 1. Local PostgreSQL 17 & Backend API (`apps/api`)
1. Install workspace dependencies:
   ```powershell
   npm install
   ```
2. Configure environment variables (see [ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md)):
   - Copy `apps/api/.env.example` to `apps/api/.env`
   - Set `DATABASE_URL` pointing to `127.0.0.1:5432/bookbridge`, plus 32+ char `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
3. Start PostgreSQL 17, apply migrations, and seed categories/colleges:
   ```powershell
   & "$env:USERPROFILE\PostgreSQL\17\pgsql\bin\postgres.exe" -D "$env:USERPROFILE\PostgreSQL\17\data" -h 127.0.0.1 -p 5432
   npm run prisma:generate
   npm --workspace=apps/api run prisma:migrate:deploy
   npm --workspace=apps/api run prisma:seed
   ```
4. Start the API:
   ```powershell
   npm run dev:api
   ```

### 2. Web Application (`apps/web`)
```powershell
npm run dev:web
```

### 3. Flutter Android App (`apps/mobile`)
```powershell
cd C:\Projects\bookbridge\apps\mobile
flutter pub get
flutter run
```
See [docs/ANDROID_EMULATOR_SETUP.md](./docs/ANDROID_EMULATOR_SETUP.md) for emulator details.

## Production Docker Compose
```bash
# Development Compose
docker compose up --build

# Production Compose
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

## Testing & Quality
```powershell
npm --workspace=apps/api run lint:check
npm run build:api
npm run test:api
npm run test:api:e2e
npm --workspace=apps/api run test:integration
npm run lint:web
npm run typecheck:web
npm --workspace=apps/web run test
npm run build:web
cd apps/mobile; flutter analyze; flutter test
```

## Reference Guides
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- [PRODUCTION_CHECKLIST.md](./PRODUCTION_CHECKLIST.md)
- [SECURITY_AUDIT.md](./SECURITY_AUDIT.md)
- [BACKUP_RESTORE_GUIDE.md](./BACKUP_RESTORE_GUIDE.md)
- [ENVIRONMENT_VARIABLES.md](./ENVIRONMENT_VARIABLES.md)
- [DEVELOPMENT_PROGRESS.md](./DEVELOPMENT_PROGRESS.md)
