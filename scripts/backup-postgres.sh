#!/usr/bin/env bash
set -euo pipefail

DB_NAME="${POSTGRES_DB:-bookbridge}"
DB_USER="${POSTGRES_USER:-bookbridge}"
DB_HOST="${POSTGRES_HOST:-localhost}"
DB_PORT="${POSTGRES_PORT:-5432}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "$BACKUP_DIR"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
TARGET_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.dump"

if [[ -e "$TARGET_FILE" ]]; then
  echo "Refusing to overwrite existing backup: $TARGET_FILE" >&2
  exit 1
fi

echo "Creating backup of $DB_NAME -> $TARGET_FILE"
pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -F c -b -f "$TARGET_FILE" "$DB_NAME"

if [[ ! -s "$TARGET_FILE" ]]; then
  echo "Backup file is empty: $TARGET_FILE" >&2
  exit 1
fi

if [[ "$RETENTION_DAYS" -gt 0 ]]; then
  find "$BACKUP_DIR" -type f -name "${DB_NAME}_*.dump" -mtime "+${RETENTION_DAYS}" -delete
fi

echo "Backup completed: $TARGET_FILE"
