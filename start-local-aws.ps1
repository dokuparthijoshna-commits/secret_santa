$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$motoPython = Join-Path $root '.venv\Scripts\python.exe'
$tsxBin = Join-Path $root 'frontend\node_modules\.bin\tsx.cmd'
$serverScript = Join-Path $root 'backend\local-aws-server.ts'
$frontendDir = Join-Path $root 'frontend'

$motoProc = $null
$useEmbeddedDb = $true

if (Test-Path $motoPython) {
  try {
    & $motoPython -c "import moto" 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) {
      $useEmbeddedDb = $false
    }
  } catch {
    $useEmbeddedDb = $true
  }
}

if (-not $useEmbeddedDb) {
  Write-Host "Starting Moto AWS DynamoDB emulator on http://127.0.0.1:5000..." -ForegroundColor Cyan
  $motoProc = Start-Process -FilePath $motoPython -ArgumentList '-m', 'moto.server', '-H', '127.0.0.1', '-p', '5000' -PassThru -NoNewWindow
  Start-Sleep -Seconds 2
  Write-Host "Starting Local AWS Lambda/DynamoDB API on http://127.0.0.1:4000..." -ForegroundColor Cyan
  $apiProc = Start-Process -FilePath $tsxBin -ArgumentList $serverScript -WorkingDirectory $frontendDir -PassThru -NoNewWindow
} else {
  Write-Host "Moto Python runtime unavailable; starting Local AWS API with embedded DynamoDB wire-protocol server on http://127.0.0.1:5000..." -ForegroundColor Yellow
  $apiProc = Start-Process -FilePath $tsxBin -ArgumentList $serverScript, '--embedded-db' -WorkingDirectory $frontendDir -PassThru -NoNewWindow
}

Start-Sleep -Seconds 2

Write-Host "Starting Vite Frontend on http://localhost:5173..." -ForegroundColor Green
try {
  Push-Location $frontendDir
  npm.cmd run dev
} finally {
  Pop-Location
  if ($apiProc -and -not $apiProc.HasExited) { Stop-Process -Id $apiProc.Id -Force }
  if ($motoProc -and -not $motoProc.HasExited) { Stop-Process -Id $motoProc.Id -Force }
}
