@echo off
chcp 65001 >nul
echo ====================================
echo 服装入库销售管理系统 - 前端启动脚本
echo ====================================
echo.

cd /d "%~dp0"

echo [1/3] 检查 Node.js 环境...
node --version
if %errorlevel% neq 0 (
    echo 错误: 未找到 Node.js，请确保已安装 Node.js 16+
    pause
    exit /b 1
)

echo.
echo [2/3] 安装依赖...
call npm install
if %errorlevel% neq 0 (
    echo 错误: 依赖安装失败
    pause
    exit /b 1
)

echo.
echo [3/3] 启动前端开发服务器...
echo.
echo 服务地址: http://localhost:16701
echo.
call npm run dev

pause
