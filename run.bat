@echo off
title TOEIC Study Companion Launcher
color 0a

echo =============================================================
echo 🚀 TOEIC STUDY COMPANION - PORT VERIFICATION ^& SERVER START
echo =============================================================

set PORT=3000
set PID=

echo [1/3] Checking if port %PORT% is in use...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr /r /c:":%PORT% "') do (
    set PID=%%a
)

if "%PID%"=="" (
    echo [OK] Port %PORT% is free.
) else (
    echo [WARN] Port %PORT% is occupied by process PID %PID%.
    echo [2/3] Terminating process PID %PID% to release port %PORT%...
    taskkill /f /pid %PID% >nul 2>&1
    echo [OK] Port %PORT% is now free.
    ping 127.0.0.1 -n 2 >nul
)

echo [3/3] Launching Node.js web server continuously...
echo =============================================================

:server_loop
node server.js
echo.
echo [WARN] Server stopped or crashed. Restarting in 2 seconds...
ping 127.0.0.1 -n 3 >nul
goto server_loop
