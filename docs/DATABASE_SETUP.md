# Local & Production PostgreSQL Database Setup (BOOKBRIDGE)

BOOKBRIDGE owns and operates its own **PostgreSQL** database—no BaaS or third-party managed backend dependencies.

## Local Development Database (Windows)

- **Engine:** PostgreSQL 17.12 (x86_64)
- **Host:** `localhost`
- **Port:** `5432`
- **Database:** `bookbridge`
- **Test Database:** `bookbridge_test`
- **Authentication:** `scram-sha-256`

### Local Environment Configuration (`apps/api/.env`)

```env
DATABASE_URL=postgresql://<DB_USER>:<DB_PASSWORD>@localhost:5432/bookbridge?schema=public
```

### Common Commands

```powershell
# Generate Prisma Client
npm run prisma:generate

# Create & apply migrations in development
cd C:\Projects\bookbridge\apps\api
npx prisma migrate dev

# Apply migrations in staging / production
npm run prisma:migrate:deploy
```

## Production VPS Guidelines

1. Bind PostgreSQL to `127.0.0.1` or private VPC interface only—never expose port `5432` publicly.
2. Enforce TLS (`sslmode=require`) if database runs on a separate private node.
3. Run least-privilege application role (no superuser access from `apps/api`).
4. Automate daily `pg_dump` backups (see [DATABASE_BACKUP_RESTORE.md](./DATABASE_BACKUP_RESTORE.md)).
