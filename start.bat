@echo off
cd /d "%~dp0"

echo ==========================================
echo    TieZ Local MQTT Server
echo ==========================================
echo.

REM Check Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install Node.js first.
    echo         https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js detected:
node --version
echo.

REM Install dependencies on first run
if not exist "node_modules\" (
    echo [INFO] First run, installing dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] Failed to install dependencies.
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed.
    echo.
) else (
    echo [OK] Dependencies already installed.
    echo.
)

echo [INFO] Starting MQTT server...
echo [INFO] Keep this window running. Press Ctrl+C to stop.
echo.

node index.js

echo.
echo [INFO] Server stopped.
pause