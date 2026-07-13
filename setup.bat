@echo off
REM ============================================================
REM  RoStats - one-time setup
REM  Installs dependencies, creates the database, generates the
REM  Prisma client. Run this ONCE before start-server / start-data.
REM ============================================================
title RoStats Setup
cd /d "%~dp0"

echo.
echo ===============================================
echo   RoStats setup - installing dependencies
echo ===============================================
echo.

call npm install
if errorlevel 1 (
  echo.
  echo [ERROR] npm install failed. Make sure Node.js is installed.
  pause
  exit /b 1
)

echo.
echo ===============================================
echo   Creating database + Prisma client
echo ===============================================
echo.

call npx prisma migrate deploy
call npx prisma generate

echo.
echo ===============================================
echo   Setup complete!
echo.
echo   Next:
echo     1) Double-click  start-server.bat   (the website)
echo     2) Double-click  start-data.bat     (the data collector)
echo     3) Open          http://localhost:3000
echo ===============================================
echo.
pause
