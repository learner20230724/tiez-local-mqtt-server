@echo off
echo [INFO] Stopping TieZ MQTT Server...
taskkill /F /IM node.exe >nul 2>&1
echo [OK] Done.
timeout /t 1 >nul
