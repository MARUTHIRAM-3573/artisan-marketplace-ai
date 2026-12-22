param(
    [switch]$SkipBackend,
    [switch]$SkipMobile,
    [switch]$SkipAi,
    [switch]$SkipDocker
)

$ErrorActionPreference = "Continue"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

$summary = @()
$hasFailure = $false

function Add-Result($Component, $Check, $Result, $Details) {
    $script:summary += [pscustomobject]@{
        Component = $Component
        Check     = $Check
        Result    = $Result
        Details   = $Details
    }
    if ($Result -eq "FAIL") { $script:hasFailure = $true }
}

function Resolve-WorkingPython {
    $candidates = @(
        (Join-Path $RepoRoot "ai-service\.venv\Scripts\python.exe"),
        (Join-Path $env:APPDATA "uv\python\cpython-3.11-windows-x86_64-none\python.exe"),
        (Join-Path $env:LOCALAPPDATA "uv\python\cpython-3.11-windows-x86_64-none\python.exe"),
        "python",
        "python3"
    )
    foreach ($cand in $candidates) {
        if ($cand -match "\\") {
            if (-not (Test-Path $cand)) { continue }
        } elseif (-not (Get-Command $cand -ErrorAction SilentlyContinue)) {
            continue
        }
        try {
            $ver = & $cand --version 2>&1
            if ($LASTEXITCODE -eq 0 -and "$ver" -match "^Python 3\.") {
                return $cand
            }
        } catch {
            continue
        }
    }
    return $null
}

Write-Host "=== Artisan Marketplace AI - Project-Wide Validation ===" -ForegroundColor Cyan

# 1. Docker Compose config
if (-not $SkipDocker) {
    Write-Host "`n[1/4] Validating Docker Compose config..." -ForegroundColor Yellow
    if (Get-Command docker -ErrorAction SilentlyContinue) {
        docker compose config --quiet 2>&1
        if ($LASTEXITCODE -eq 0) {
            Add-Result "Docker" "Compose config" "PASS" "docker compose config --quiet exited 0"
        } else {
            Add-Result "Docker" "Compose config" "FAIL" "Exit code $LASTEXITCODE"
        }
    } else {
        Add-Result "Docker" "Compose config" "BLOCKED" "docker CLI not installed"
    }
}

# 2. Backend Maven tests
if (-not $SkipBackend) {
    Write-Host "`n[2/4] Running Backend Maven tests..." -ForegroundColor Yellow
    Push-Location (Join-Path $RepoRoot "backend")
    $mvnCmd = if (Get-Command mvn -ErrorAction SilentlyContinue) { "mvn" } else { ".\mvnw.cmd" }
    $mvnOut = & $mvnCmd test -B 2>&1
    $mvnExit = $LASTEXITCODE
    Pop-Location
    $mvnSummary = ($mvnOut | Select-String "Tests run:.*Skipped:" | Select-Object -Last 1).Line
    if ($mvnExit -eq 0) {
        Add-Result "Backend" "Maven tests" "PASS" ($mvnSummary -replace "\[INFO\]\s*", "")
    } else {
        Add-Result "Backend" "Maven tests" "FAIL" "Exit code $mvnExit"
    }
}

# 3. Mobile TypeScript & Jest
if (-not $SkipMobile) {
    Write-Host "`n[3/4] Running Mobile TypeScript & Jest tests..." -ForegroundColor Yellow
    Push-Location (Join-Path $RepoRoot "mobile")
    npm run typecheck 2>&1 | Out-Null
    $tcExit = $LASTEXITCODE
    if ($tcExit -eq 0) {
        Add-Result "Mobile" "TypeScript" "PASS" "tsc --noEmit exited 0"
    } else {
        Add-Result "Mobile" "TypeScript" "FAIL" "Exit code $tcExit"
    }

    $jestOut = npm test 2>&1
    $jestExit = $LASTEXITCODE
    Pop-Location
    $jestLine = ($jestOut | Select-String "Tests:.*total" | Select-Object -Last 1).Line
    if ($jestExit -eq 0) {
        Add-Result "Mobile" "Jest" "PASS" ($jestLine.Trim())
    } else {
        Add-Result "Mobile" "Jest" "FAIL" "Exit code $jestExit"
    }
}

# 4. AI Service Pytest
if (-not $SkipAi) {
    Write-Host "`n[4/4] Running AI Service Pytest..." -ForegroundColor Yellow
    $pyExe = Resolve-WorkingPython
    if ($pyExe) {
        $prevPyPath = $env:PYTHONPATH
        $venvSite = Join-Path $RepoRoot "ai-service\.venv\Lib\site-packages"
        $aiRoot = Join-Path $RepoRoot "ai-service"
        if (Test-Path $venvSite) {
            $env:PYTHONPATH = "$aiRoot;$venvSite"
        } else {
            $env:PYTHONPATH = "$aiRoot"
        }
        $pyOut = & $pyExe -m pytest ai-service/tests -q 2>&1
        $pyExit = $LASTEXITCODE
        $env:PYTHONPATH = $prevPyPath
        $pySummary = ($pyOut | Select-String "passed|failed|error" | Select-Object -Last 1).Line
        if ($pyExit -eq 0) {
            Add-Result "AI Service" "Pytest" "PASS" "$pySummary (via $(Split-Path $pyExe -Leaf))"
        } else {
            Add-Result "AI Service" "Pytest" "FAIL" "Exit code $pyExit ($pySummary)"
        }
    } else {
        Add-Result "AI Service" "Pytest" "BLOCKED" "No permitted Python 3 interpreter found"
    }
}

Write-Host "`n=== Validation Summary ===" -ForegroundColor Cyan
$summary | Format-Table -AutoSize

if ($hasFailure) { exit 1 }
exit 0
