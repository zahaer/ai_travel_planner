# AI Travel Planner

一个基于 AI 的智能旅行规划应用，使用 Next.js、Supabase 和阿里云 DashScope（通义千问）构建。

## 📖 功能特性

- 🤖 **AI 智能规划**：使用大语言模型（通义千问）自动生成旅行行程
- 🗺️ **地图可视化**：集成高德地图，实时显示行程地点和路线
- 💰 **预算管理**：自动计算和追踪旅行费用
- 🎤 **语音输入**：支持语音输入，快速创建和修改行程
- 📱 **响应式设计**：适配移动端和桌面端
- 🔐 **用户认证**：基于 Supabase 的用户注册和登录系统

## 🛠️ 技术栈

- **前端框架**：Next.js 14 (React 18 + TypeScript)
- **数据库**：Supabase (PostgreSQL)
- **AI 服务**：阿里云 DashScope (通义千问)
- **地图服务**：高德地图 (AMap)
- **状态管理**：SWR
- **语音识别**：Web Speech API

## 🚀 快速开始

### 前置要求

- Node.js 18+ 或 Docker
- Supabase 项目（用于数据库和认证）
- 阿里云 DashScope API Key（用于 AI 功能）
- 高德地图 API Key（可选，用于地图功能）

### 方法一：使用 Docker（推荐）

1. **克隆项目**

```bash
git clone <repository-url>
cd ai_travel_planner
```

2. **配置环境变量**

复制 `.env.example` 并创建 `.env` 文件：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入必要的配置：

```env
# Supabase 配置（必需）
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# 阿里云 DashScope API 配置（必需）
DASHSCOPE_API_KEY=your_dashscope_api_key
DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com/api/v1

# 高德地图 API Key（可选，但推荐）
NEXT_PUBLIC_AMAP_KEY=your_amap_api_key
```

3. **运行 Docker Compose**

```bash
docker-compose up -d
```

应用将在 http://localhost:3000 启动。

4. **停止服务**

```bash
docker-compose down
```

### 方法二：本地开发

1. **安装依赖**

```bash
npm install
```

2. **配置环境变量**

在项目根目录下创建 `.env.local` 文件（**注意**：开发环境使用 `.env.local`，不是 `.env`）：

```env
# Supabase 配置（必需）
# 从 Supabase 项目设置 > API 中获取
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# 阿里云 DashScope API 配置（必需）
DASHSCOPE_API_KEY=sk-xxxxxxxxxxxxx
DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com/api/v1

# 高德地图 API Key（可选）
NEXT_PUBLIC_AMAP_KEY=xxxxxxxxxxxxx
```

**重要提示**：
- 文件必须命名为 `.env.local`（开发环境）或 `.env`（生产环境）
- 文件必须在项目根目录，与 `package.json` 同级
- 修改环境变量后必须**重启开发服务器**（`npm run dev`）
- 如果看到示例 URL（如 `your-project.supabase.co`），说明环境变量未正确读取

详细配置说明请查看 [ENV_SETUP.md](ENV_SETUP.md)

3. **运行数据库迁移**

在 Supabase 控制台执行以下 SQL 脚本（按顺序执行）：

1. `migrations/001_init_schema.sql` - 创建基础表结构
2. `migrations/002_budget_triggers.sql` - 预算触发器
3. `migrations/003_user_profile_trigger.sql` - 用户配置自动创建触发器
4. `migrations/004_fix_coordinate_precision.sql` - 修复坐标字段精度（如果已创建表，需要执行此脚本）

或使用 Supabase 迁移功能：

在 Supabase 控制台的 SQL 编辑器中执行所有迁移脚本。

4. **启动开发服务器**

```bash
npm run dev
```

应用将在 http://localhost:3000 启动。

5. **构建生产版本**

```bash
npm run build
npm start
```

## 🐳 Docker 构建

### 单独构建 Docker 镜像

```bash
docker build -t ai-travel-planner:latest .
```

### 运行 Docker 容器

```bash
docker run -d \
  -p 3000:3000 \
  --name ai-travel-planner \
  --env-file .env \
  ai-travel-planner:latest
```

## 📁 项目结构

```
ai_travel_planner/
├── components/          # React 组件
│   ├── MapView.tsx     # 地图组件
│   └── VoiceRecorder.tsx # 语音录制组件
├── lib/                # 工具库和 API 客户端
│   ├── ai.ts           # AI 服务封装
│   ├── api.ts          # API 客户端封装
│   ├── supabaseClient.ts # Supabase 客户端
│   ├── types.ts        # TypeScript 类型定义
│   └── voice.ts        # 语音识别工具
├── migrations/         # 数据库迁移脚本
│   ├── 001_init_schema.sql
│   └── 002_budget_triggers.sql
├── pages/              # Next.js 页面和 API 路由
│   ├── api/            # API 端点
│   │   ├── ai/         # AI 相关 API
│   │   └── health.ts   # 健康检查
│   ├── auth/           # 认证页面
│   ├── trips/          # 行程页面
│   └── index.tsx       # 首页
├── .env.example        # 环境变量示例
├── docker-compose.yml  # Docker Compose 配置
├── Dockerfile          # Docker 构建文件
└── README.md           # 项目文档
```

## 🔧 环境变量说明

### 必需配置

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase 项目 URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase 匿名密钥
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase 服务角色密钥（用于服务端操作）
- `DASHSCOPE_API_KEY`: 阿里云 DashScope API 密钥

### 可选配置

- `NEXT_PUBLIC_AMAP_KEY`: 高德地图 API Key（不配置将影响地图功能）
- `DASHSCOPE_BASE_URL`: DashScope API 基础 URL（默认已配置）
- `NEXT_PUBLIC_BASE_URL`: 应用基础 URL（默认：http://localhost:3000）

## 🗄️ 数据库设置

### 使用 Supabase

1. 在 [Supabase](https://supabase.com) 创建新项目
2. 获取项目 URL 和 API 密钥
3. 在 SQL 编辑器中执行迁移脚本（位于 `migrations/` 目录）

### 迁移脚本说明

- `001_init_schema.sql`: 创建用户、行程、行程项、费用等核心表
- `002_budget_triggers.sql`: 创建预算自动计算的触发器

## 🎯 使用指南

### 创建新行程

1. 登录后，点击"创建新行程"
2. 选择文字或语音输入方式
3. 描述您的旅行需求，例如："我想去日本，5天，预算1万元，喜欢美食和动漫，带孩子"
4. AI 将自动生成详细的行程规划

### 管理费用

1. 在行程详情页，点击"添加费用"
2. 填写费用信息（描述、金额、类别、日期）
3. 系统自动更新预算剩余

### 查看地图

行程详情页会自动显示所有地点的地图标记，点击标记可查看详细信息。

## 🚢 部署

### 使用 Docker 镜像（推荐）

#### 方式一：从 GitHub 源码构建

```bash
# 1. 克隆项目
git clone <repository-url>
cd ai_travel_planner

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入实际配置

# 3. 构建并运行
docker-compose up -d --build
```

#### 方式二：使用预构建的 Docker 镜像

从阿里云镜像仓库拉取：

```bash
# 登录阿里云镜像仓库
docker login registry.cn-hangzhou.aliyuncs.com

# 拉取镜像（请替换为实际的命名空间）
docker pull registry.cn-hangzhou.aliyuncs.com/YOUR_NAMESPACE/ai-travel-planner:latest

# 创建环境变量文件
cp .env.example .env
# 编辑 .env 文件，填入实际配置

# 运行容器
docker run -d \
  -p 3000:3000 \
  --name ai-travel-planner \
  --env-file .env \
  --restart unless-stopped \
  registry.cn-hangzhou.aliyuncs.com/YOUR_NAMESPACE/ai-travel-planner:latest
```

### GitHub Actions 自动构建

项目配置了 GitHub Actions 工作流，会在推送到 main 分支时自动构建 Docker 镜像并推送到阿里云镜像仓库。

#### 配置 GitHub Secrets

在 GitHub 仓库设置中添加以下 Secrets：

- `ALIYUN_ACR_USERNAME`: 阿里云镜像仓库用户名
- `ALIYUN_ACR_PASSWORD`: 阿里云镜像仓库密码
- `ALIYUN_ACR_NAMESPACE`: 阿里云镜像仓库命名空间
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase URL（用于构建）
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase Anon Key（用于构建）
- `NEXT_PUBLIC_AMAP_KEY`: 高德地图 Key（用于构建，可选）

## 🔍 故障排查

### 常见问题

1. **应用无法启动**
   - 检查环境变量是否正确配置
   - 确认 Supabase 连接正常
   - 查看 Docker 日志：`docker-compose logs`

2. **地图不显示**
   - 检查高德地图 API Key 是否正确
   - 确认 API Key 已启用 Web 端服务

3. **AI 功能不可用**
   - 验证 DashScope API Key 是否有效
   - 检查 API 配额是否充足

4. **数据库连接失败**
   - 确认 Supabase 项目状态正常
   - 检查网络连接和防火墙设置

### 查看日志

使用 Docker Compose：

```bash
docker-compose logs -f web
```

直接运行容器：

```bash
docker logs -f ai-travel-planner
```

## 📝 注意事项

⚠️ **重要**：所有 API Key 必须通过环境变量配置，切勿在代码中硬编码。

## 📄 许可证

请查看 [LICENSE](LICENSE) 文件了解详细信息。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📞 支持

如有问题，请提交 Issue 或联系维护者。

