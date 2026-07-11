$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $PSScriptRoot
$LogDir = Join-Path $Root '.local-logs'
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

function Test-PortOpen {
  param([int]$Port)
  $Connection = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  return $null -ne $Connection
}

function Start-ServiceProcess {
  param(
    [string]$Name,
    [string]$WorkingDirectory,
    [string]$Command,
    [int]$Port
  )

  if (Test-PortOpen -Port $Port) {
    Write-Host "$Name already running on port $Port"
    return
  }

  $LogPath = Join-Path $LogDir "$Name.log"
  $Wrapped = "Set-Location -LiteralPath '$WorkingDirectory'; $Command *>> '$LogPath'"
  Start-Process -FilePath 'powershell' `
    -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', $Wrapped) `
    -WindowStyle Hidden | Out-Null
  Write-Host "Started $Name on port $Port. Log: $LogPath"
}

Start-ServiceProcess `
  -Name 'api-fastapi' `
  -WorkingDirectory (Join-Path $Root 'api-fastapi') `
  -Command '$env:APP_ENV=''development''; .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 9105 --reload' `
  -Port 9105

Start-ServiceProcess `
  -Name 'blog-next' `
  -WorkingDirectory (Join-Path $Root 'blog') `
  -Command 'npm run dev' `
  -Port 9102

Start-ServiceProcess `
  -Name 'admin-umi' `
  -WorkingDirectory (Join-Path $Root 'admin-umi') `
  -Command 'npm run dev' `
  -Port 9180

Write-Host ''
Write-Host 'Front:  http://localhost:9102'
Write-Host 'Admin:  http://localhost:9180/login'
Write-Host 'API:    http://127.0.0.1:9105/health'
