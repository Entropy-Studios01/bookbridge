param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [string]$TargetDatabase = "bookbridge_restore_test",
  [string]$DbHost = "127.0.0.1",
  [int]$Port = 5432,
  [string]$Username = "bookbridge_dev",
  [switch]$AllowOverwriteTarget
)

$ErrorActionPreference = "Stop"

if ($TargetDatabase -eq "bookbridge" -and -not $AllowOverwriteTarget) {
  throw "Refusing to restore directly into primary 'bookbridge' database without -AllowOverwriteTarget."
}

if (-not (Test-Path $BackupFile)) {
  throw "Backup file not found: $BackupFile"
}

$pgBin = Join-Path $env:USERPROFILE "PostgreSQL\17\pgsql\bin"
$pgRestore = if (Get-Command pg_restore -ErrorAction SilentlyContinue) { "pg_restore" } else { Join-Path $pgBin "pg_restore.exe" }
$psql = if (Get-Command psql -ErrorAction SilentlyContinue) { "psql" } else { Join-Path $pgBin "psql.exe" }

Write-Host "Restoring '$BackupFile' into database '$TargetDatabase'..."
& $pgRestore -h $DbHost -p $Port -U $Username -d $TargetDatabase --clean --if-exists --no-owner $BackupFile
if ($LASTEXITCODE -ne 0) {
  throw "pg_restore failed with exit code $LASTEXITCODE"
}

$rowCheck = & $psql -h $DbHost -p $Port -U $Username -d $TargetDatabase -t -A -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';"
if ($LASTEXITCODE -ne 0) {
  throw "Post-restore verification query failed"
}

Write-Host "Restore verified successfully in '$TargetDatabase'. Public tables restored: $($rowCheck.Trim())"
