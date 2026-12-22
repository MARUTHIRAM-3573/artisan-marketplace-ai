$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

Write-Host "=== Artisan Marketplace AI - Safe Stop ===" -ForegroundColor Cyan
Write-Host "Stopping containers without removing persistent database or media volumes..." -ForegroundColor Gray

docker info --format "{{.ServerVersion}}" *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[INFO] Docker Engine is not running; no containers to stop." -ForegroundColor Yellow
    exit 0
}

docker compose down
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] docker compose down exited with code $LASTEXITCODE" -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host "[OK] Services stopped safely. Persistent volumes were preserved." -ForegroundColor Green
