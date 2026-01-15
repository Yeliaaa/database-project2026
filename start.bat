@echo off
chcp 65001 >nul
echo ========================================
echo   餐厅管理系统 - 快速启动脚本
echo ========================================
echo.

REM 检查是否激活了conda环境
where conda >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未找到 Conda，请先安装 Conda 或激活 Conda 环境
    pause
    exit /b 1
)

REM 检查是否在canteen环境中
echo [1/5] 检查 Conda 环境...
call conda info --envs | findstr "canteen" >nul
if %errorlevel% neq 0 (
    echo [提示] 未找到 canteen 环境，正在创建...
    call conda env create -f environment.yml
    if %errorlevel% neq 0 (
        echo [错误] Conda 环境创建失败
        pause
        exit /b 1
    )
)

REM 激活conda环境
echo [2/5] 激活 Conda 环境...
call conda activate canteen
if %errorlevel% neq 0 (
    echo [错误] 无法激活 canteen 环境
    pause
    exit /b 1
)

REM 检查.env文件
echo [3/5] 检查环境配置...
if not exist .env (
    echo [提示] 未找到 .env 文件，正在从 env.example 创建...
    copy env.example .env >nul
    echo [重要] 请编辑 .env 文件，设置数据库密码！
    echo.
    pause
)

REM 检查node_modules
echo [4/5] 检查依赖包...
if not exist node_modules (
    echo [提示] 正在安装依赖包...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖包安装失败
        pause
        exit /b 1
    )
)

REM 检查数据库是否已初始化（简单检查）
echo [5/5] 检查数据库...
echo [提示] 如果数据库未初始化，请运行: npm run init-db
echo.

REM 启动服务器
echo ========================================
echo   正在启动服务器...
echo ========================================
echo.
call npm start

pause

