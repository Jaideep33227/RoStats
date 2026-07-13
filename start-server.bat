@echo off
REM ============================================================
REM  RoStats - host the website (PRODUCTION mode)
REM  Builds an optimized bundle then serves it. Much faster than
REM  dev mode (no per-page compile). Use start-server-dev.bat if
REM  you're editing code and want hot-reload.
REM ============================================================
title RoStats Server
cd /d "%~dp0"

echo.
echo ===============================================
echo   RoStats website (production)
echo   Building optimized bundle (first run is slow)...
echo ===============================================
echo.

call npm run build
if errorlevel 1 (
  echo.
  echo [ERROR] Build failed. Run start-server-dev.bat for details.
  pause
  exit /b 1
)

echo.
echo ===============================================
echo   Serving at http://localhost:3000
echo   (leave this window open; Ctrl+C to stop)
echo ===============================================
echo.
call npm run start
pause
