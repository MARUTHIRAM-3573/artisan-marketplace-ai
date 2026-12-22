param(
    [string]$BaseUrl = "http://localhost:8080"
)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$pythonExe = Join-Path $scriptDir "..\ai-service\.venv\Scripts\python.exe"
$pyScript = Join-Path $scriptDir "seed_demo_data.py"

& $pythonExe $pyScript $BaseUrl
