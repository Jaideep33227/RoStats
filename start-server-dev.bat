@echo off
REM ============================================================
REM  RoStats - host the website (DEV mode, hot-reload)
REM  Use this while editing code. Slower first page loads because
REM  each route compiles on demand. For day-to-day use, prefer
REM  start-server.bat (production).
REM ============================================================
title RoStats Server (dev)
cd /d "%~dp0"

echo.
echo ===============================================
echo   RoStats website (dev / hot-reload)
echo   http://localhost:3000  (Ctrl+C to stop)
echo ===============================================
echo.
call npm run dev
pause
