# BOOKBRIDGE — PostgreSQL Backup & Restore Guide

## Overview
BOOKBRIDGE stores all transactional, user, listing, chat, and audit data in PostgreSQL 17. Backups use PostgreSQL custom archive format (`-F c`) with unique millisecond-precision timestamps so existing backups are never accidentally overwritten.

---

## 1. Automated & Manual Backups

### Windows PowerShell (Local / Windows Host)
```powershell
cd C:\Projects\bookbridge
.\scripts\backup-postgres.ps1 -DatabaseName "bookbridge" -Username "bookbridge_dev" -RetentionDays 14
```

### Linux / VPS (Ubuntu Production)
```bash
cd /opt/bookbridge
POSTGRES_DB=bookbridge POSTGRES_USER=bookbridge RETENTION_DAYS=14 ./scripts/backup-postgres.sh
```

- Output path (default): `./backups/bookbridge_YYYYMMDD_HHMMSS.dump`
- Existing files with the same name cause the script to abort rather than overwrite.
- Backups older than `RetentionDays` (`14` days default) are automatically pruned after a successful non-empty dump.

---

## 2. Safe Restore Procedure (Isolated Verification First)

Always restore and verify into a **separate test database** (`bookbridge_restore_test`) before ever touching a primary database. Both scripts block restoring into `bookbridge` unless an explicit overwrite flag is provided.

### Windows PowerShell
```powershell
cd C:\Projects\bookbridge
.\scripts\restore-postgres.ps1 -BackupFile "C:\Projects\bookbridge\backups\bookbridge_YYYYMMDD_HHMMSS_fff.dump" -TargetDatabase "bookbridge_restore_test" -Username "bookbridge_dev"
```

### Linux / VPS
```bash
./scripts/restore-postgres.sh ./backups/bookbridge_YYYYMMDD_HHMMSS.dump bookbridge_restore_test
```

### Primary Recovery (Emergency Only)
```powershell
.\scripts\restore-postgres.ps1 -BackupFile "C:\Projects\bookbridge\backups\bookbridge_YYYYMMDD_HHMMSS_fff.dump" -TargetDatabase "bookbridge" -Username "bookbridge_dev" -AllowOverwriteTarget
```

---

## 3. Retention & Off-Host Storage Policy
- **Daily dumps**: Retain for 14 days locally.
- **Weekly snapshots**: Copy one weekly archive off-server to encrypted object storage (S3/MinIO/B2) and retain for 90 days.
- **Verification**: Periodically run a test restore into `bookbridge_restore_test` and confirm row counts match (`users`, `listings`, `orders`, `admin_audit_logs`) plus `/api/v1/health/ready` returns `200 ready`.
