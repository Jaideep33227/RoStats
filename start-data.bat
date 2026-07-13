@echo off
REM ============================================================
REM  RoStats - data collector
REM  Continuously pulls public Roblox data on a schedule:
REM    games + ranks + global  every 5 min
REM    UGC / catalog           every 30 min
REM    avatars (sample)        every 2 min
REM    badges / limiteds / etc on their own timers
REM  Keeps every tracked game updating, and grows the dataset
REM  over time (DB + trending + creator catalogs + search).
REM ============================================================
title RoStats Data Collector
cd /d "%~dp0"

echo.
echo ===============================================
echo   RoStats data collector
echo   Pulling public Roblox data on a schedule.
echo   (leave this window open; Ctrl+C to stop)
echo ===============================================
echo.

call npm run collect
pause
