$ErrorActionPreference = 'SilentlyContinue'

$Ports = @(9102, 9180, 9105)
$Processes = foreach ($Port in $Ports) {
  Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
    Select-Object @{ Name = 'Port'; Expression = { $Port } }, OwningProcess
}

$Processes |
  Where-Object { $_.OwningProcess -and $_.OwningProcess -ne 0 } |
  Sort-Object OwningProcess -Unique |
  ForEach-Object {
    Write-Host "Stopping PID $($_.OwningProcess) on port $($_.Port)"
    Stop-Process -Id $_.OwningProcess -Force
  }

Write-Host 'Done.'
