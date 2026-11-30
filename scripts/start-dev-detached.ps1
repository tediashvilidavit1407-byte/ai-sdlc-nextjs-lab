# Launches the dev server as an independent background process (no window, not tied to this terminal).
$root = Split-Path -Parent $PSScriptRoot
$listening = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($listening) {
  Write-Output "Dev server already running on http://localhost:3000 (PID $($listening[0].OwningProcess))."
  exit 0
}
$result = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine      = "cmd.exe /c `"$root\scripts\start-dev.cmd`""
  CurrentDirectory = $root
}
if ($result.ReturnValue -ne 0) { throw "Failed to start dev server (code $($result.ReturnValue))." }
Write-Output "Dev server starting (PID $($result.ProcessId)). Log: $root\logs\dev-server.log"
