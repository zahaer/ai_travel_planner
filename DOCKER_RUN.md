# Docker 运行指南

## 前置要求

1. 安装 Docker Desktop（Windows/Mac）或 Docker Engine（Linux）
2. 确保 Docker 正在运行

## 快速开始

### 1. 创建环境变量文件

复制 `.env.example` 并创建 `.env` 文件：

```bash
# Windows PowerShell
Copy-Item .env.example .env

# Linux/Mac
cp .env.example .env
```

### 2. 编辑环境变量

编辑 `.env` 文件，填入您的实际配置：

```env
# Supabase 配置（必需）
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# 阿里云 DashScope API 配置（必需）
DASHSCOPE_API_KEY=your_dashscope_api_key
DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com/api/v1

# 高德地图 API Key（可选，但推荐）
NEXT_PUBLIC_AMAP_KEY=your_amap_api_key
```

### 3. 构建并运行

```bash
# 构建并启动容器
docker-compose up -d --build

# 查看日志
docker-compose logs -f

# 停止容器
docker-compose down
```

### 4. 访问应用

应用将在 http://localhost:3000 启动

## 常用命令

### 查看容器状态

```bash
docker-compose ps
```

### 查看日志

```bash
# 实时查看日志
docker-compose logs -f web

# 查看最近 100 行日志
docker-compose logs --tail=100 web
```

### 重启容器

```bash
docker-compose restart web
```

### 停止并删除容器

```bash
docker-compose down
```

### 停止并删除容器和镜像

```bash
docker-compose down --rmi all
```

### 进入容器

```bash
docker-compose exec web sh
```

## 故障排查

### 1. 容器无法启动

检查日志：

```bash
docker-compose logs web
```

### 2. 端口被占用

如果 3000 端口被占用，修改 `docker-compose.yml` 中的端口映射：

```yaml
ports:
  - "3001:3000"  # 将主机端口改为 3001
```

### 3. 环境变量未生效

确保 `.env` 文件在项目根目录，并且格式正确（没有多余的空格或引号）。

### 4. 构建失败

清理并重新构建：

```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### 5. 健康检查失败

检查应用是否正常运行：

```bash
curl http://localhost:3000/api/health
```

## 生产环境部署

### 使用 Docker 镜像

1. 构建镜像：

```bash
docker build -t ai-travel-planner:latest .
```

2. 运行容器：

```bash
docker run -d \
  -p 3000:3000 \
  --name ai-travel-planner \
  --env-file .env \
  --restart unless-stopped \
  ai-travel-planner:latest
```

### 使用 Docker Compose

```bash
docker-compose -f docker-compose.yml up -d
```

## 注意事项

1. **环境变量**：确保 `.env` 文件包含所有必需的环境变量
2. **数据库迁移**：首次运行前，需要在 Supabase 控制台执行数据库迁移脚本
3. **API 密钥**：确保所有 API 密钥都有效且有足够的配额
4. **网络**：确保容器可以访问外部 API（Supabase、DashScope、高德地图）

