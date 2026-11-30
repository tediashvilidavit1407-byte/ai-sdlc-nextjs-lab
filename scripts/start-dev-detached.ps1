# Starts the dev server through Windows Task Scheduler (task "ai-sdlc-dev-server", no triggers),
# so it runs independently of any terminal or Claude session. Falls back to WMI if the task is missing.
$root = Split-Path -Parent $PSScriptRoot
$listening = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($listening) {
  Write-Output "Dev server already running on http://localhost:3000 (PID $($listening[0].OwningProcess))."
  exit 0
}
if (Get-ScheduledTask -TaskName "ai-sdlc-dev-server" -ErrorAction SilentlyContinue) {
  Start-ScheduledTask -TaskName "ai-sdlc-dev-server"
  Write-Output "Dev server starting via Task Scheduler. Log: $root\logs\dev-server.log"
  exit 0
}
$result = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine      = "cmd.exe /c `"$root\scripts\start-dev.cmd`""
  CurrentDirectory = $root
}
if ($result.ReturnValue -ne 0) { throw "Failed to start dev server (code $($result.ReturnValue))." }
Write-Output "Dev server starting (PID $($result.ProcessId)). Log: $root\logs\dev-server.log"
