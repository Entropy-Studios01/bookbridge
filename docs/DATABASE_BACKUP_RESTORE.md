# PostgreSQL Backup & Restore Runbook (BOOKBRIDGE)

## Creating a Backup (`pg_dump`)

```powershell
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
pg_dump -h localhost -p 5432 -U bookbridge_dev -F c -b -v -f "bookbridge_$timestamp.dump" bookbridge
```

Or plain SQL dump:

```powershell
pg_dump -h localhost -p 5432 -U bookbridge_dev -f "bookbridge_$timestamp.sql" bookbridge
```

## Restoring a Backup (`pg_restore` / `psql`)

```powershell
# Custom-format dump
pg_restore -h localhost -p 5432 -U bookbridge_dev -d bookbridge --clean --if-exists "bookbridge_YYYYMMDD_HHMMSS.dump"

# Plain SQL dump
psql -h localhost -p 5432 -U bookbridge_dev -d bookbridge -f "bookbridge_YYYYMMDD_HHMMSS.sql"
```

## Verification Checklist

1. Confirm row counts on `users`, `books`, `listings`, and `orders` after restore.
2. Verify `/api/v1/health/ready` returns `200 ready`.
3. Store production backups encrypted off-server with retention rotation.
