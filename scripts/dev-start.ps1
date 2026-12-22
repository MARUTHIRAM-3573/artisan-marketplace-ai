param(
    [switch]$NoBuild,
    [switch]$Detach = $true
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

Write-Host "=== Artisan Marketplace AI - Start Dev Environment ===" -ForegroundColor Cyan

# Ensure .env exists (never overwrite an existing .env)
if (-not (Test-Path ".env")) {
    Write-Host "[!] No root .env file found." -ForegroundColor Yellow
    Write-Host "    Copy .env.example to .env and set strong values for POSTGRES_PASSWORD and JWT_SECRET." -ForegroundColor Yellow
    Write-Host "    Example:" -ForegroundColor Gray
    Write-Host "      Copy-Item .env.example .env" -ForegroundColor Gray
    Write-Host "    Proceeding with docker-compose.yml defaults is NOT recommended for non-local use." -ForegroundColor Yellow
}

# Verify Docker Engine is reachable
$dockerCheck = docker info --format "{{.ServerVersion}}" 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[BLOCKED] Docker Engine is not running or unreachable." -ForegroundColor Red
    Write-Host "          Start Docker Desktop, then re-run .\scripts\dev-start.ps1" -ForegroundColor Yellow
    Write-Host "          Or start services locally (see README.md -> Local Setup Instructions)." -ForegroundColor Yellow
    exit 1
}
Write-Host "[OK] Docker Engine version: $dockerCheck" -ForegroundColor Green

# Validate Compose configuration first
docker compose config --quiet
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] docker-compose.yml validation failed." -ForegroundColor Red
    exit 1
}

$argsList = @("compose", "up")
if (-not $NoBuild) { $argsList += "--build" }
if ($Detach) { $argsList += "-d" }

Write-Host "Running: docker $($argsList -join ' ')" -ForegroundColor Cyan
& docker @argsList
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] docker compose up failed with exit code $LASTEXITCODE" -ForegroundColor Red
    exit $LASTEXITCODE
}

if ($Detach) {
    Write-Host "`nCurrent container status:" -ForegroundColor Cyan
    docker compose ps
    Write-Host "`nRun .\scripts\check-health.ps1 to verify service readiness." -ForegroundColor Green
}
