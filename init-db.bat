@echo off
chcp 65001 >nul
echo ========================================
echo   数据库初始化脚本
echo ========================================
echo.

REM 检查是否激活了conda环境
where conda >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未找到 Conda，请先安装 Conda
    pause
    exit /b 1
)

REM 激活conda环境
call conda activate canteen
if %errorlevel% neq 0 (
    echo [错误] 无法激活 canteen 环境，请先运行: conda env create -f environment.yml
    pause
    exit /b 1
)

REM 检查.env文件
if not exist .env (
    echo [错误] 未找到 .env 文件，请先复制 env.example 为 .env 并配置数据库信息
    pause
    exit /b 1
)

REM 运行初始化脚本
echo 正在初始化数据库...
echo.
call npm run init-db

if %errorlevel% equ 0 (
    echo.
    echo ========================================
    echo   数据库初始化完成！
    echo ========================================
    echo.
    echo 现在可以运行 start.bat 启动服务器了
) else (
    echo.
    echo ========================================
    echo   数据库初始化失败！
    echo ========================================
    echo.
    echo 请检查：
    echo 1. MySQL 服务是否启动
    echo 2. .env 文件中的数据库配置是否正确
    echo 3. 数据库用户是否有足够权限
)

echo.
pause

