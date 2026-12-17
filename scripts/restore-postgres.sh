#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup_file.dump> [target_database]" >&2
  exit 1
fi

BACKUP_FILE="$1"
TARGET_DB="${2:-bookbridge_restore_test}"
DB_USER="${POSTGRES_USER:-bookbridge}"
DB_HOST="${POSTGRES_HOST:-localhost}"
DB_PORT="${POSTGRES_PORT:-5432}"

if [[ "$TARGET_DB" == "bookbridge" && "${ALLOW_OVERWRITE_PRIMARY:-false}" != "true" ]]; then
  echo "Refusing to restore into primary 'bookbridge' database unless ALLOW_OVERWRITE_PRIMARY=true" >&2
  exit 1
fi

if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

pg_restore -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$TARGET_DB" --clean --if-exists --no-owner "$BACKUP_FILE"
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$TARGET_DB" -t -A -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';"
