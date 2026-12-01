# Serves the site in production mode on http://localhost:3000 (fast; used by the desktop shortcut).
# Rebuilds first only when source or content changed since the last build.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$node = "C:\Program Files\nodejs\node.exe"
$next = Join-Path $root "node_modules\next\dist\bin\next"
New-Item -ItemType Directory -Force logs | Out-Null
$log = Join-Path $root "logs\dev-server.log"

$buildId = Join-Path $root ".next\BUILD_ID"
$lastBuild = if (Test-Path $buildId) { (Get-Item $buildId).LastWriteTime } else { [datetime]::MinValue }
$watched = @("src", "supabase\seed", "public") | ForEach-Object { Get-ChildItem $_ -Recurse -File -ErrorAction SilentlyContinue }
$watched += Get-ChildItem next.config.ts, package.json, pnpm-lock.yaml -ErrorAction SilentlyContinue
$newest = ($watched | Measure-Object LastWriteTime -Maximum).Maximum

if ($newest -gt $lastBuild) {
  "[$(Get-Date -Format s)] Source changed since last build; running next build..." | Out-File $log -Append -Encoding utf8
  & $node $next build *>> $log
  if ($LASTEXITCODE -ne 0) { "[$(Get-Date -Format s)] Build failed." | Out-File $log -Append -Encoding utf8; exit 1 }
}
"[$(Get-Date -Format s)] Starting production server on :3000" | Out-File $log -Append -Encoding utf8
& $node $next start --port 3000 *>> $log
