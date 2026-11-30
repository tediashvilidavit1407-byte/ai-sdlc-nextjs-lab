# Stops whatever is listening on port 3000 (the dev server).
$conn = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if (-not $conn) { Write-Output "No dev server on port 3000."; exit 0 }
Stop-Process -Id $conn[0].OwningProcess -Force
Write-Output "Stopped dev server (PID $($conn[0].OwningProcess))."
