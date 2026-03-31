@echo off
chcp 65001 >nul
echo ====================================
echo 服装入库销售管理系统 - 后端启动脚本
echo ====================================
echo.

cd /d "%~dp0"

echo [1/3] 检查 Python 环境...
python --version
if %errorlevel% neq 0 (
    echo 错误: 未找到 Python，请确保已安装 Python 3.9+
    pause
    exit /b 1
)

echo.
echo [2/3] 安装依赖...
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
if %errorlevel% neq 0 (
    echo 警告: 依赖安装可能有问题，请检查
)

echo.
echo [3/3] 启动后端服务...
echo.
echo 服务地址: http://0.0.0.0:16601
echo API 前缀: /api/v1
echo.
python run.py

pause
