@echo off
chcp 65001 >nul
echo ====================================
echo Starting Clothing Inventory System
echo ====================================
echo.

cd /d "%~dp0"

echo Starting Backend...
start "Backend" cmd /k "cd /d "%~dp0backend" && start.bat"

echo Starting Frontend...
start "Frontend" cmd /k "cd /d "%~dp0frontend" && start.bat"

echo Starting Mobile App...
start "MobileApp" cmd /k "cd /d "%~dp0mobile-app" && start.bat"
