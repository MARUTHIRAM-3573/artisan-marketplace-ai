param(
    [string]$BackendUrl = "http://localhost:8080",
    [string]$AiServiceUrl = "http://localhost:8000",
    [string]$DbHost = "localhost",
    [int]$DbPort = 5432
)

$ErrorActionPreference = "Continue"
Write-Host "=== Artisan Marketplace AI - Health Check ===" -ForegroundColor Cyan

$results = @()

# 1. PostgreSQL TCP reachability
$pgReachable = Test-NetConnection -ComputerName $DbHost -Port $DbPort -InformationLevel Quiet -WarningAction SilentlyContinue
$results += [pscustomobject]@{
    Service  = "PostgreSQL"
    Target   = "${DbHost}:${DbPort}"
    Status   = if ($pgReachable) { "REACHABLE" } else { "DOWN" }
    Details  = if ($pgReachable) { "TCP port accepting connections" } else { "TCP port unreachable" }
}

# 2. FastAPI AI Service /health
try {
    $aiResp = Invoke-RestMethod -Uri "$AiServiceUrl/health" -Method Get -TimeoutSec 3 -ErrorAction Stop
    $results += [pscustomobject]@{
        Service = "AI Service"
        Target  = "$AiServiceUrl/health"
        Status  = if ($aiResp.status -eq "ok") { "HEALTHY" } else { "DEGRADED" }
        Details = "status=$($aiResp.status)"
    }
} catch {
    $results += [pscustomobject]@{
        Service = "AI Service"
        Target  = "$AiServiceUrl/health"
        Status  = "DOWN"
        Details = "Unreachable"
    }
}

# 3. Spring Boot Backend /api/health
try {
    $beResp = Invoke-RestMethod -Uri "$BackendUrl/api/health" -Method Get -TimeoutSec 3 -ErrorAction Stop
    $results += [pscustomobject]@{
        Service = "Backend API"
        Target  = "$BackendUrl/api/health"
        Status  = if ($beResp.status -eq "ok") { "HEALTHY" } else { "DEGRADED" }
        Details = "status=$($beResp.status)"
    }
} catch {
    $results += [pscustomobject]@{
        Service = "Backend API"
        Target  = "$BackendUrl/api/health"
        Status  = "DOWN"
        Details = "Unreachable"
    }
}

# 4. Spring Boot DB readiness /api/health/db
try {
    $dbResp = Invoke-RestMethod -Uri "$BackendUrl/api/health/db" -Method Get -TimeoutSec 3 -ErrorAction Stop
    $results += [pscustomobject]@{
        Service = "Backend->DB"
        Target  = "$BackendUrl/api/health/db"
        Status  = if ($dbResp.database -eq "up") { "HEALTHY" } else { "DEGRADED" }
        Details = "database=$($dbResp.database)"
    }
} catch {
    $results += [pscustomobject]@{
        Service = "Backend->DB"
        Target  = "$BackendUrl/api/health/db"
        Status  = "DOWN"
        Details = "Unreachable or DB down"
    }
}

$results | Format-Table -AutoSize

# Optional Docker container summary
docker info --format "{{.ServerVersion}}" *> $null
if ($LASTEXITCODE -eq 0) {
    Write-Host "Docker Containers:" -ForegroundColor Cyan
    docker compose ps
} else {
    Write-Host "[INFO] Docker Engine is not currently running." -ForegroundColor Gray
}

# Optional authenticated psql check if PGPASSWORD is set in env
if ($env:PGPASSWORD) {
    $psql = Get-Command psql -ErrorAction SilentlyContinue
    if (-not $psql -and (Test-Path "C:\Program Files\PostgreSQL\18\bin\psql.exe")) {
        $psql = Get-Item "C:\Program Files\PostgreSQL\18\bin\psql.exe"
    }
    if ($psql) {
        $dbName = if ($env:POSTGRES_DB) { $env:POSTGRES_DB } else { "artisanmarket" }
        $dbUser = if ($env:POSTGRES_USER) { $env:POSTGRES_USER } else { "postgres" }
        & $psql.FullName -h $DbHost -p $DbPort -U $dbUser -d $dbName -w -c "SELECT 1 AS ok;" *> $null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "[OK] Authenticated psql query succeeded against database '$dbName'." -ForegroundColor Green
        } else {
            Write-Host "[WARN] psql query failed against database '$dbName' (exit $LASTEXITCODE)." -ForegroundColor Yellow
        }
    }
}
