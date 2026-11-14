@echo off
title WorkSphere - University Academic Automation

echo ==========================================
echo  WorkSphere - University Academic System
echo ==========================================
echo.

REM --- Navigate to server folder ---
cd /d "%~dp0server"

REM --- Install dependencies if node_modules is missing ---
if not exist "node_modules" (
    echo [1/3] Installing server dependencies (first time only)...
    call npm install
    echo.
) else (
    echo [1/3] Dependencies already installed. Skipping npm install.
    echo.
)

echo [2/3] Starting the server on http://localhost:5000 ...
echo.
echo  Landing page:      http://localhost:5000/
echo  Login page:        http://localhost:5000/login.html
echo  Admin dashboard:   http://localhost:5000/admin/dashboard.html
echo  Health check:      http://localhost:5000/api/health
echo.
echo  Default admin credentials:
echo    Email:    admin@uni.com
echo    Password: admin123
echo.
echo ==========================================
echo  Press Ctrl+C to stop the server
echo ==========================================
echo.

REM --- Open browser automatically ---
timeout /t 3 /nobreak >nul
start "" "http://localhost:5000"

REM --- Start the server ---
node server.js

pause
