# Docker 运行脚本
# 用于快速启动 AI Travel Planner 应用

Write-Host "======================================" -ForegroundColor Cyan
Write-Host "AI Travel Planner - Docker 启动脚本" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# 检查 Docker 是否安装
Write-Host "检查 Docker..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version
    Write-Host "✓ Docker 已安装: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker 未安装或未启动" -ForegroundColor Red
    Write-Host "请先安装 Docker Desktop 并确保它正在运行" -ForegroundColor Red
    exit 1
}

# 检查 .env 文件
Write-Host ""
Write-Host "检查环境变量文件..." -ForegroundColor Yellow
if (Test-Path .env) {
    Write-Host "✓ .env 文件已存在" -ForegroundColor Green
} else {
    Write-Host "✗ .env 文件不存在" -ForegroundColor Red
    Write-Host "正在从 .env.local 复制..." -ForegroundColor Yellow
    
    if (Test-Path .env.local) {
        Copy-Item .env.local .env
        Write-Host "✓ 已从 .env.local 创建 .env 文件" -ForegroundColor Green
        Write-Host "⚠️  请检查 .env 文件中的配置是否正确" -ForegroundColor Yellow
    } else {
        Write-Host "✗ .env.local 文件也不存在" -ForegroundColor Red
        Write-Host "请创建 .env 文件并配置以下环境变量：" -ForegroundColor Yellow
        Write-Host "  - NEXT_PUBLIC_SUPABASE_URL" -ForegroundColor White
        Write-Host "  - NEXT_PUBLIC_SUPABASE_ANON_KEY" -ForegroundColor White
        Write-Host "  - SUPABASE_SERVICE_ROLE_KEY" -ForegroundColor White
        Write-Host "  - DASHSCOPE_API_KEY" -ForegroundColor White
        Write-Host "  - NEXT_PUBLIC_AMAP_KEY (可选)" -ForegroundColor White
        exit 1
    }
}

# 检查 Docker Compose
Write-Host ""
Write-Host "检查 Docker Compose..." -ForegroundColor Yellow
try {
    $composeVersion = docker-compose --version
    Write-Host "✓ Docker Compose 已安装: $composeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker Compose 未安装" -ForegroundColor Red
    exit 1
}

# 停止现有容器
Write-Host ""
Write-Host "停止现有容器（如果有）..." -ForegroundColor Yellow
docker-compose down 2>&1 | Out-Null

# 构建并启动
Write-Host ""
Write-Host "构建 Docker 镜像..." -ForegroundColor Yellow
docker-compose build

if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ 构建失败" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "启动容器..." -ForegroundColor Yellow
docker-compose up -d

if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ 启动失败" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "======================================" -ForegroundColor Green
Write-Host "✓ 应用已启动！" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Green
Write-Host ""
Write-Host "访问地址: http://localhost:3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "常用命令：" -ForegroundColor Yellow
Write-Host "  查看日志: docker-compose logs -f" -ForegroundColor White
Write-Host "  停止容器: docker-compose down" -ForegroundColor White
Write-Host "  重启容器: docker-compose restart" -ForegroundColor White
Write-Host ""

# 等待几秒后显示日志
Start-Sleep -Seconds 2
Write-Host "显示容器日志（按 Ctrl+C 退出）..." -ForegroundColor Yellow
Write-Host ""
docker-compose logs -f

