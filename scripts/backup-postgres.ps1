param(
  [string]$DatabaseName = "bookbridge",
  [string]$DbHost = "127.0.0.1",
  [int]$Port = 5432,
  [string]$Username = "bookbridge_dev",
  [string]$BackupDir = "C:\Projects\bookbridge\backups",
  [int]$RetentionDays = 14
)

$ErrorActionPreference = "Stop"

$pgBin = Join-Path $env:USERPROFILE "PostgreSQL\17\pgsql\bin"
$pgDump = if (Get-Command pg_dump -ErrorAction SilentlyContinue) { "pg_dump" } else { Join-Path $pgBin "pg_dump.exe" }
if (-not (Test-Path $pgDump) -and -not (Get-Command $pgDump -ErrorAction SilentlyContinue)) {
  throw "pg_dump not found in PATH or $pgBin"
}

if (-not (Test-Path $BackupDir)) {
  New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss_fff"
$targetFile = Join-Path $BackupDir "${DatabaseName}_${timestamp}.dump"
if (Test-Path $targetFile) {
  throw "Backup file already exists and will not be overwritten: $targetFile"
}

Write-Host "Creating PostgreSQL backup for '$DatabaseName' -> $targetFile"
& $pgDump -h $DbHost -p $Port -U $Username -F c -b -f $targetFile $DatabaseName
if ($LASTEXITCODE -ne 0) {
  if (Test-Path $targetFile) { Remove-Item $targetFile -Force }
  throw "pg_dump failed with exit code $LASTEXITCODE"
}

$info = Get-Item $targetFile
if ($info.Length -le 0) {
  throw "Backup file is empty: $targetFile"
}

if ($RetentionDays -gt 0) {
  $cutoff = (Get-Date).AddDays(-$RetentionDays)
  Get-ChildItem -Path $BackupDir -Filter "${DatabaseName}_*.dump" |
    Where-Object { $_.LastWriteTime -lt $cutoff } |
    ForEach-Object {
      Write-Host "Removing expired backup: $($_.FullName)"
      Remove-Item $_.FullName -Force
    }
}

Write-Host "Backup completed successfully ($($info.Length) bytes): $targetFile"
$targetFile
