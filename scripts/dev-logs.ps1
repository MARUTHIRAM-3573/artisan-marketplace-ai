param(
    [ValidateSet("all", "postgres", "ai-service", "backend")]
    [string]$Service = "all",
    [int]$Tail = 100,
    [switch]$Follow
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

docker info --format "{{.ServerVersion}}" *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[BLOCKED] Docker Engine is not running." -ForegroundColor Red
    exit 1
}

$cmd = @("compose", "logs", "--tail", "$Tail")
if ($Follow) { $cmd += "-f" }
if ($Service -ne "all") { $cmd += $Service }

& docker @cmd
