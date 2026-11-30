@echo off
rem Starts the Next.js dev server on port 3000 and writes its output to logs\dev-server.log.
rem Run via scripts\start-dev-detached.ps1 so it does not depend on any terminal or Claude session.
cd /d "%~dp0.."
if not exist logs mkdir logs
"C:\Program Files\nodejs\node.exe" node_modules\next\dist\bin\next dev --port 3000 >> logs\dev-server.log 2>&1
