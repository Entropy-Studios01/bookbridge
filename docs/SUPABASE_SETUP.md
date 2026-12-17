# Supabase PostgreSQL Setup Guide (BOOKBRIDGE)

BOOKBRIDGE uses **Supabase PostgreSQL** solely as a managed PostgreSQL database (and optional storage provider later), keeping all business logic inside the **NestJS** API (`apps/api`).

## Required Credentials

Before running Prisma migrations or Phase 1 database features, obtain the following from your Supabase project:

1. Open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **Project Settings → Database** (or click **Connect** at the top of the project dashboard).
3. Copy the two PostgreSQL connection strings:
   - **`DATABASE_URL`** — **Transaction pooler** URI (port `6543`, includes `?pgbouncer=true`). Used by the NestJS runtime via Prisma Client.
   - **`DIRECT_URL`** — **Direct connection** URI (port `5432`). Used by Prisma CLI for `prisma migrate dev` and `prisma migrate deploy`.

> Note: Make sure `?sslmode=require` (or `&sslmode=require` when query params already exist) is appended to both URLs.

## Local Configuration Steps

1. Copy the template file:
   ```bash
   copy apps\api\.env.example apps\api\.env
   ```
2. Edit `apps/api/.env` and replace the placeholder values for `DATABASE_URL` and `DIRECT_URL` with your real Supabase connection strings.
3. Also set strong random secrets (minimum 32 characters) for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` before starting Phase 1.
4. Verify connectivity:
   ```bash
   npm run prisma:generate
   npm run dev:api
   ```
   Then visit `http://localhost:4000/api/v1/health/ready` — it should return `200 OK` with `"database": { "status": "up" }`.

## Security Reminders

- Never commit `apps/api/.env` or paste real database passwords into source files.
- Use separate Supabase projects for `development`, `staging`, and `production`.
