# AI Travel Planner - 提交说明

## 📦 Docker 镜像下载和运行

### 方式一：从阿里云镜像仓库拉取（推荐）

```bash
# 1. 登录阿里云镜像仓库
docker login registry.cn-hangzhou.aliyuncs.com
# 用户名和密码请查看提交的文档

# 2. 拉取镜像
docker pull registry.cn-hangzhou.aliyuncs.com/YOUR_NAMESPACE/ai-travel-planner:latest

# 3. 创建环境变量文件
cat > .env << EOF
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
DASHSCOPE_API_KEY=your_dashscope_api_key
NEXT_PUBLIC_AMAP_KEY=your_amap_key
EOF

# 4. 运行容器
docker run -d \
  -p 3000:3000 \
  --name ai-travel-planner \
  --env-file .env \
  --restart unless-stopped \
  registry.cn-hangzhou.aliyuncs.com/YOUR_NAMESPACE/ai-travel-planner:latest
```

### 方式二：使用导出的镜像文件

如果提供了 `.tar` 或 `.tar.gz` 镜像文件：

```bash
# 1. 导入镜像
docker load -i ai-travel-planner.tar
# 或如果压缩了
gunzip ai-travel-planner.tar.gz
docker load -i ai-travel-planner.tar

# 2. 创建环境变量文件（同上）
cat > .env << EOF
...
EOF

# 3. 运行容器
docker run -d \
  -p 3000:3000 \
  --name ai-travel-planner \
  --env-file .env \
  --restart unless-stopped \
  ai-travel-planner:latest
```

## 🔑 API Key 配置

### 必需配置

所有 API Key 需要通过环境变量文件 `.env` 配置：

1. **Supabase 配置**
   - 在 [Supabase](https://supabase.com) 创建项目
   - 获取项目 URL 和 API 密钥
   - 在 Supabase SQL 编辑器中执行 `migrations/` 目录下的迁移脚本

2. **阿里云 DashScope API Key**
   - 登录 [阿里云 DashScope 控制台](https://dashscope.console.aliyun.com/)
   - 创建 API Key
   - 配置到 `DASHSCOPE_API_KEY` 环境变量

3. **高德地图 API Key**（可选）
   - 在 [高德开放平台](https://lbs.amap.com/) 申请 API Key
   - 配置到 `NEXT_PUBLIC_AMAP_KEY` 环境变量

### 环境变量模板

```env
# Supabase 配置（必需）
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# 阿里云 DashScope API 配置（必需）
DASHSCOPE_API_KEY=your_dashscope_api_key_here
DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com/api/v1

# 高德地图 API Key（可选）
NEXT_PUBLIC_AMAP_KEY=your_amap_api_key_here
```

## 🗄️ 数据库初始化

1. 登录 Supabase 控制台
2. 进入 SQL 编辑器
3. 按顺序执行以下迁移脚本：

```sql
-- 1. 执行 migrations/001_init_schema.sql
-- 2. 执行 migrations/002_budget_triggers.sql
-- 3. 执行 migrations/003_user_profile_trigger.sql
-- 4. 执行 migrations/004_fix_coordinate_precision.sql（修复坐标字段精度）
```

**重要**：如果您的数据库已经创建，必须执行第 4 个迁移脚本来修复坐标字段精度，否则无法保存经纬度坐标。

## 🚀 启动应用

### 使用 Docker

```bash
# 确保 .env 文件已配置
docker run -d \
  -p 3000:3000 \
  --name ai-travel-planner \
  --env-file .env \
  --restart unless-stopped \
  ai-travel-planner:latest

# 查看日志
docker logs -f ai-travel-planner
```

### 使用 Docker Compose

```bash
# 确保 .env 文件已配置
docker-compose up -d

# 查看日志
docker-compose logs -f
```

应用启动后，访问 http://localhost:3000

## ✅ 验证安装

1. 访问 http://localhost:3000
2. 注册新账号
3. 创建新行程（使用文字或语音输入）
4. 查看生成的行程和地图

## 📋 功能测试清单

- [ ] 用户注册和登录
- [ ] 创建新行程（文字输入）
- [ ] 创建新行程（语音输入）
- [ ] 查看行程详情
- [ ] 查看地图标记
- [ ] 添加费用记录
- [ ] 预算自动计算
- [ ] 多设备数据同步

## 🔍 故障排查

### 应用无法启动

```bash
# 检查容器状态
docker ps -a

# 查看日志
docker logs ai-travel-planner

# 检查环境变量
docker exec ai-travel-planner env | grep -E "SUPABASE|DASHSCOPE|AMAP"
```

### 数据库连接失败

- 确认 Supabase 项目 URL 和密钥正确
- 检查 Supabase 项目状态
- 确认已执行数据库迁移脚本

### AI 功能不可用

- 验证 DashScope API Key 是否有效
- 检查 API 配额
- 查看应用日志中的错误信息

### 地图不显示

- 确认高德地图 API Key 已配置
- 检查 API Key 是否启用 Web 端服务
- 查看浏览器控制台错误信息

## 📞 技术支持

如有问题，请查看：
- GitHub Issues: [项目地址]
- 项目文档: README.md

## 📝 注意事项

1. **API Key 安全**：所有 API Key 必须通过环境变量配置，不要硬编码在代码中
2. **数据库迁移**：首次运行前必须执行数据库迁移脚本
3. **端口占用**：确保 3000 端口未被占用
4. **网络连接**：确保服务器可以访问 Supabase、DashScope 和高德地图 API

