# Serves the site in production mode on http://localhost:3000 (fast; used by the desktop shortcut).
# Rebuilds first only when source or content changed since the last build.
# Node runs under cmd.exe so its stderr output (warnings) cannot abort this script
# and the log stays plain UTF-8.
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
New-Item -ItemType Directory -Force logs | Out-Null

$buildId = Join-Path $root ".next\BUILD_ID"
$lastBuild = if (Test-Path $buildId) { (Get-Item $buildId).LastWriteTime } else { [datetime]::MinValue }
$watched = @("src", "supabase\seed", "public") | ForEach-Object { Get-ChildItem $_ -Recurse -File -ErrorAction SilentlyContinue }
$watched += Get-ChildItem next.config.ts, package.json, pnpm-lock.yaml -ErrorAction SilentlyContinue
$newest = ($watched | Measure-Object LastWriteTime -Maximum).Maximum

$node = '"C:\Program Files\nodejs\node.exe"'
$next = "node_modules\next\dist\bin\next"
$start = "$node $next start --port 3000 >> logs\dev-server.log 2>&1"
# Clean build: an incremental build can reuse stale cached database results in prerendered pages.
if ($newest -gt $lastBuild) {
  $cmd = "echo [build] source changed, running next build >> logs\dev-server.log && (if exist .next rmdir /s /q .next) && $node $next build >> logs\dev-server.log 2>&1 && $start"
} else {
  $cmd = "echo [start] build is up to date >> logs\dev-server.log && $start"
}
cmd.exe /c $cmd
