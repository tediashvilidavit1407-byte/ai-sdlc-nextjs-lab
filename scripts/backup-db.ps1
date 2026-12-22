<#
  Monthly Supabase database backup (audit DATA-001, free-plan alternative to Pro backups).

  One-time setup (run yourself, the connection string never leaves this machine):
    powershell -ExecutionPolicy Bypass -File scripts\backup-db.ps1 -Setup
      -> asks only for the database password, builds the "Session pooler" URI ($Template) and stores
         it encrypted with Windows DPAPI: only this Windows user on this PC can read it.
    powershell -ExecutionPolicy Bypass -File scripts\backup-db.ps1 -Register
      -> creates the Windows scheduled task (1st of every month, 12:00, runs late if the PC was off).

  Normal run (what the scheduled task does):
    powershell -ExecutionPolicy Bypass -File scripts\backup-db.ps1

  A failed run writes FAILED to backup.log, shows a Windows notification and exits with code 1
  (Task Scheduler: "Last Run Result" 0x1). To see the notification once without a backup:
    powershell -ExecutionPolicy Bypass -File scripts\backup-db.ps1 -TestNotice

  Output: $BackupDir\ncoapa-YYYY-MM-DD_HHmm.dump (pg_dump custom format: schemas public, auth, storage).
  Keeps the newest $Keep dumps. Every run is appended to $BackupDir\backup.log.
  Restore (into an empty project): pg_restore --no-owner --no-privileges -d "<target URI>" <file>.dump
  Not covered: files in Storage buckets (site photos, ID cards); only their database rows.

  Sensitive data: the dumps are NOT encrypted and include the auth schema (user emails, password
  hashes) and personal data from public tables. Run once yourself, after -Setup:
    powershell -ExecutionPolicy Bypass -File scripts\backup-db.ps1 -Protect
      -> limits $BackupDir to this Windows user and SYSTEM (removes inherited access such as Users).
  For encryption at rest, turn on BitLocker for drive D: (Windows Pro) or keep $BackupDir on an
  encrypted drive. Never copy the dumps to a synced or shared folder.
#>
param(
  [switch]$Setup,
  [switch]$Register,
  [switch]$TestNotice,
  [switch]$Protect,
  [string]$BackupDir = 'D:\Backups\ncoapa-db',
  [int]$Keep = 12,
  [string]$Template = 'postgresql://postgres.pavndfetqwzlmxxbwvjz:[YOUR-DATABASE-PASSWORD]@aws-1-eu-north-1.pooler.supabase.com:5432/postgres'
)

$ErrorActionPreference = 'Stop'
# Not under AppData: apps packaged as MSIX see a virtualized AppData, the task scheduler would not.
$secretFile = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.ncoapa-backup\db-url.xml'
$taskName = 'NCOAPA monthly DB backup'

function Find-PgTool([string]$name) {
  $cmd = Get-Command $name -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $hit = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\$name.exe" -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1
  if ($hit) { return $hit.FullName }
  throw "$name not found. Install PostgreSQL 17 command line tools first."
}

# Anything that looks like a connection string never reaches the log or the screen.
function Hide-Secrets([string]$text) {
  return ($text -replace 'postgres(ql)?://\S+', '<redacted>')
}

# A failed run must not be silent: show a Windows notification (best effort, no extra modules).
# The task runs as the signed-in user (InteractiveToken), so the notification reaches the desktop.
function Show-FailureNotice([string]$msg) {
  try {
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    $icon = New-Object System.Windows.Forms.NotifyIcon
    $icon.Icon = [System.Drawing.SystemIcons]::Warning
    $icon.Visible = $true
    $icon.ShowBalloonTip(30000, 'NCOAPA database backup FAILED', "$msg`nDetails: $BackupDir\backup.log",
      [System.Windows.Forms.ToolTipIcon]::Error)
    Start-Sleep -Seconds 15
    $icon.Dispose()
  }
  catch {
    # Never let the notification itself hide the real failure; the log and exit code still stand.
  }
}

function Write-Log([string]$msg) {
  New-Item -ItemType Directory -Force $BackupDir | Out-Null
  $line = '{0:yyyy-MM-dd HH:mm:ss} {1}' -f (Get-Date), $msg
  Add-Content -Path (Join-Path $BackupDir 'backup.log') -Value $line -Encoding utf8
  Write-Output $line
}

if ($Setup) {
  # Only the password is secret; the rest is the project's public "Session pooler" URI.
  $secure = Read-Host 'Supabase database password' -AsSecureString
  $plain = [System.Net.NetworkCredential]::new('', $secure).Password
  if (-not $plain) { throw 'Empty password, nothing saved.' }
  $uri = $Template.Replace('[YOUR-DATABASE-PASSWORD]', [uri]::EscapeDataString($plain))
  New-Item -ItemType Directory -Force (Split-Path $secretFile) | Out-Null
  ConvertTo-SecureString $uri -AsPlainText -Force | Export-Clixml -Path $secretFile   # DPAPI: this user + PC only
  $plain = $null; $uri = $null
  Write-Output "Saved (encrypted) to $secretFile"
  return
}

if ($Protect) {
  # Locale-independent: grant by SID, not by the (translated) account names.
  New-Item -ItemType Directory -Force $BackupDir | Out-Null
  $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
  # No /T here: it would strip inheritance from every file, and the (OI)(CI) grants do not apply
  # to files, which leaves them with an empty access list (nobody can read the dumps).
  icacls.exe $BackupDir /inheritance:r /grant:r "*${sid}:(OI)(CI)F" "*S-1-5-18:(OI)(CI)F" | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "icacls failed (exit $LASTEXITCODE)" }
  # Existing files inherit the restricted access from the folder. /reset fails on an empty folder.
  if (Get-ChildItem -LiteralPath $BackupDir -Force) {
    icacls.exe "$BackupDir\*" /reset /T | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "icacls reset failed (exit $LASTEXITCODE)" }
  }
  Write-Output "Access to $BackupDir is now limited to this Windows user and SYSTEM."
  return
}

if ($TestNotice) {
  # Shows the failure notification once, without touching the database or the backup folder.
  Show-FailureNotice 'Test only: this is how a failed backup will look.'
  return
}

if ($Register) {
  $ps = [Security.SecurityElement]::Escape((Get-Command powershell.exe).Source)
  $taskArgs = [Security.SecurityElement]::Escape("-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`"")
  # Task XML: monthly on the 1st at 12:00; StartWhenAvailable runs it at the next logon if the PC was off.
  $xml = @"
<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo><Description>Monthly pg_dump of the NCOAPA Supabase database (DATA-001).</Description></RegistrationInfo>
  <Triggers>
    <CalendarTrigger>
      <StartBoundary>2026-01-01T12:00:00</StartBoundary>
      <ScheduleByMonth>
        <DaysOfMonth><Day>1</Day></DaysOfMonth>
        <Months><January/><February/><March/><April/><May/><June/><July/><August/><September/><October/><November/><December/></Months>
      </ScheduleByMonth>
    </CalendarTrigger>
  </Triggers>
  <Principals><Principal id="Author"><LogonType>InteractiveToken</LogonType><RunLevel>LeastPrivilege</RunLevel></Principal></Principals>
  <Settings>
    <StartWhenAvailable>true</StartWhenAvailable>
    <RunOnlyIfNetworkAvailable>true</RunOnlyIfNetworkAvailable>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <ExecutionTimeLimit>PT30M</ExecutionTimeLimit>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
  </Settings>
  <Actions Context="Author"><Exec><Command>$ps</Command><Arguments>$taskArgs</Arguments></Exec></Actions>
</Task>
"@
  $tmp = Join-Path $env:TEMP 'ncoapa-backup-task.xml'
  Set-Content -Path $tmp -Value $xml -Encoding Unicode
  schtasks.exe /Create /F /TN $taskName /XML $tmp | Out-Null
  Remove-Item $tmp
  if ($LASTEXITCODE -ne 0) { throw "schtasks failed (exit $LASTEXITCODE)" }
  Write-Output "Scheduled task '$taskName' registered: 1st of every month at 12:00."
  return
}

try {
  if (-not (Test-Path $secretFile)) { throw "No connection string at $secretFile. Run with -Setup first." }
  $url = [System.Net.NetworkCredential]::new('', (Import-Clixml $secretFile)).Password
  $pgDump = Find-PgTool 'pg_dump'
  $pgRestore = Find-PgTool 'pg_restore'

  New-Item -ItemType Directory -Force $BackupDir | Out-Null
  $file = Join-Path $BackupDir ('ncoapa-{0:yyyy-MM-dd_HHmm}.dump' -f (Get-Date))
  # pg_dump writes to a .tmp file first. Only a dump that passes the checks below is renamed to
  # .dump, so a broken or partial file never counts toward $Keep and never pushes out a good one.
  $tmpFile = "$file.tmp"

  # The password goes to pg_dump through PGPASSWORD, not on the command line, where other
  # processes can read it. The URI passed to pg_dump has no password in it.
  if ($url -notmatch '^(postgres(?:ql)?://[^:@/]+):([^@]*)@(.+)$') {
    throw 'Stored connection string has an unexpected format. Run with -Setup again.'
  }
  $dbUrl = "$($Matches[1])@$($Matches[3])"
  $env:PGPASSWORD = [uri]::UnescapeDataString($Matches[2])

  # Windows PowerShell 5.1 turns every stderr line of a native command into an error record when
  # it is redirected with 2>&1; with 'Stop' a mere pg_dump warning would abort the run.
  # So run pg_dump with 'Continue' and judge success by its exit code only.
  $ErrorActionPreference = 'Continue'
  $out = & $pgDump --dbname=$dbUrl --format=custom --compress=9 --no-owner --no-privileges `
    --schema=public --schema=auth --schema=storage --file=$tmpFile 2>&1
  $dumpExit = $LASTEXITCODE
  $ErrorActionPreference = 'Stop'
  if ($dumpExit -ne 0) {
    $detail = Hide-Secrets ((($out | Select-Object -First 3) | ForEach-Object { "$_" }) -join ' ')
    throw "pg_dump failed (exit $dumpExit): $detail"
  }

  # Verify the dump is readable and actually contains table data.
  $list = & $pgRestore --list $tmpFile
  if ($LASTEXITCODE -ne 0) { throw "pg_restore --list could not read $tmpFile" }
  $tables = ($list | Select-String 'TABLE DATA').Count
  if ($tables -lt 20) { throw "Dump looks incomplete: only $tables tables with data" }
  Move-Item -LiteralPath $tmpFile -Destination $file

  $sizeKb = [math]::Round((Get-Item $file).Length / 1KB)
  Write-Log "OK $([IO.Path]::GetFileName($file)) ($sizeKb KB, $tables tables with data)"

  Get-ChildItem $BackupDir -Filter 'ncoapa-*.dump' | Sort-Object Name -Descending |
    Select-Object -Skip $Keep | ForEach-Object { Remove-Item $_.FullName; Write-Log "Removed old $($_.Name)" }
}
catch {
  # Redact here too: an unexpected error message could still carry the connection string.
  $reason = Hide-Secrets $_.Exception.Message
  # If the log itself cannot be written (for example drive D: is missing), still show the notice.
  try { Write-Log "FAILED: $reason" } catch { $reason = "$reason (backup.log could not be written)" }
  Show-FailureNotice $reason
  exit 1   # non-zero: Task Scheduler shows "Last Run Result" 0x1
}
finally {
  Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
  if ($tmpFile -and (Test-Path -LiteralPath $tmpFile)) { Remove-Item -LiteralPath $tmpFile -Force }
  $url = $null
}
