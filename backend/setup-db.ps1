<#
  Creates the "scoopy" database user, the databases "scoopy" and "scoopy_test",
  and backend/.env with random secrets. You are asked for the postgres admin password
  by psql itself; it is not stored anywhere. Safe to run again.
#>
param(
  [string]$PgBin = 'C:\Program Files\PostgreSQL\18\bin',
  [int]$Port = 5432,
  [string]$EnvFile = (Join-Path $PSScriptRoot '.env')
)
$ErrorActionPreference = 'Stop'

function New-Secret([int]$Bytes) {
  $data = New-Object byte[] $Bytes
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($data)
  return [Convert]::ToBase64String($data).Replace('+', '-').Replace('/', '_').TrimEnd('=')
}

# keep the values from an earlier run
$settings = [ordered]@{}
if (Test-Path $EnvFile) {
  foreach ($line in Get-Content $EnvFile) {
    if ($line -match '^\s*([A-Z_]+)=(.*)$') { $settings[$Matches[1]] = $Matches[2] }
  }
}
if (-not $settings['DB_PASSWORD']) { $settings['DB_PASSWORD'] = New-Secret 24 }
if (-not $settings['JWT_SECRET']) { $settings['JWT_SECRET'] = New-Secret 48 }
if (-not $settings['ADMIN_EMAIL']) { $settings['ADMIN_EMAIL'] = 'admin@scoopy.demo' }
if (-not $settings['ADMIN_PASSWORD']) { $settings['ADMIN_PASSWORD'] = 'Scoop1-' + (New-Secret 9) }
$settings['DB_PORT'] = "$Port"

$env:SCOOPY_DB_PASSWORD = $settings['DB_PASSWORD']
try {
  Write-Host "Enter the password of the 'postgres' admin user when psql asks."
  & (Join-Path $PgBin 'psql.exe') -X -q -h localhost -p $Port -U postgres -d postgres -f (Join-Path $PSScriptRoot 'db\setup.sql')
  if ($LASTEXITCODE -ne 0) { throw 'psql failed. See the message above.' }
} finally {
  Remove-Item Env:SCOOPY_DB_PASSWORD
}

$lines = $settings.Keys | ForEach-Object { "$_=$($settings[$_])" }
[System.IO.File]::WriteAllLines($EnvFile, [string[]]$lines, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Done. Settings saved in $EnvFile"
Write-Host "Admin login for the app: $($settings['ADMIN_EMAIL'])  (password: ADMIN_PASSWORD in that file)"
