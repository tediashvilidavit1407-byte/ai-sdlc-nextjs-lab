# Opens the site in the default browser. Starts the dev server first (scheduled task) if it is not running.
param([string]$Url = "http://localhost:3000/ka")

function Test-Site {
  try { (Invoke-WebRequest $Url -UseBasicParsing -TimeoutSec 10).StatusCode -eq 200 } catch { $false }
}

if (-not (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)) {
  Start-ScheduledTask -TaskName "ai-sdlc-dev-server"
}

$deadline = (Get-Date).AddSeconds(240)
while (-not (Test-Site) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 800 }

if (Test-Site) {
  Start-Process $Url
} else {
  Add-Type -AssemblyName PresentationFramework
  [System.Windows.MessageBox]::Show(
    "სერვერი ვერ ჩაირთო. იხილეთ ლოგი: D:\Projects\ai-sdlc-nextjs-lab\logs\dev-server.log",
    "AI-SDLC Lab") | Out-Null
}
