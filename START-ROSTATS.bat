@echo off
REM ============================================================
REM  RoStats - launch EVERYTHING
REM  Opens the website + the data collector in two windows,
REM  then opens your browser. This is the one to double-click.
REM ============================================================
title RoStats Launcher
cd /d "%~dp0"

REM First run? Install + migrate if node_modules is missing.
if not exist "node_modules" (
  echo First run detected - running setup...
  call npm install
  call npx prisma migrate deploy
  call npx prisma generate
)

echo Starting the data collector in a new window...
start "RoStats Data Collector" cmd /k "npm run collect"

echo Building + starting the website in a new window (production mode)...
start "RoStats Server" cmd /k "npm run build && npm run start"

echo Waiting for the build + server to boot...
timeout /t 45 /nobreak >nul

echo Opening http://localhost:3000 ...
start "" "http://localhost:3000"

echo.
echo ===============================================
echo   RoStats is running.
echo   - Website:   http://localhost:3000
echo   - Two windows opened (server + collector).
echo   - Close those windows to stop.
echo ===============================================
echo.
pause
