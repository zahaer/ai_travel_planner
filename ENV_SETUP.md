# 环境变量配置说明

## 问题：环境变量没有被应用

如果您看到类似 `https://your-project.supabase.co` 这样的示例 URL，说明环境变量没有被正确读取。

## 解决方案

### 1. 创建环境变量文件

在项目根目录创建 `.env.local` 文件（开发环境）或 `.env` 文件（生产环境）。

**注意**：Next.js 开发环境优先读取 `.env.local`，生产环境读取 `.env`

### 2. 文件位置

确保文件在项目根目录，与 `package.json` 同级：

```
ai_travel_planner/
├── .env.local          ← 在这里创建（开发环境）
├── .env                ← 或这里（生产环境）
├── package.json
├── next.config.js
└── ...
```

### 3. 文件内容

复制以下内容到 `.env.local` 文件，并替换为您的实际值：

```env
# Supabase 配置（必需）
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# 阿里云 DashScope API 配置（必需）
DASHSCOPE_API_KEY=sk-xxxxxxxxxxxxx
DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com/api/v1

# 高德地图 API Key（可选）
NEXT_PUBLIC_AMAP_KEY=xxxxxxxxxxxxx
```

### 4. 获取 Supabase 配置

1. 登录 [Supabase](https://supabase.com)
2. 选择您的项目
3. 进入 **Settings** > **API**
4. 复制以下值：
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY`

### 5. 重启开发服务器

**重要**：修改环境变量后，必须重启 Next.js 开发服务器：

```bash
# 停止当前服务器（Ctrl+C）
# 然后重新启动
npm run dev
```

### 6. 验证配置

启动后，检查控制台是否有错误信息。如果看到：

```
⚠️  警告: 检测到示例 URL，请更新 .env.local 文件中的 NEXT_PUBLIC_SUPABASE_URL
```

说明环境变量仍然没有正确读取。

## 常见问题

### Q: 为什么使用 `.env.local` 而不是 `.env`？

A: Next.js 开发环境优先读取 `.env.local`，这样可以避免将敏感信息提交到 Git。`.env.local` 已经在 `.gitignore` 中。

### Q: 环境变量修改后没有生效？

A: 必须重启开发服务器。Next.js 只在启动时读取环境变量。

### Q: 如何确认环境变量已加载？

A: 在代码中添加临时日志：

```typescript
console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)
```

**注意**：只在开发环境使用，不要在生产环境输出敏感信息。

### Q: Docker 环境如何使用？

A: Docker 使用 `.env` 文件，通过 `docker-compose.yml` 中的 `env_file` 配置加载。

## 环境变量优先级

Next.js 按以下顺序读取环境变量（后面的会覆盖前面的）：

1. `.env`
2. `.env.local`（开发环境）
3. `.env.development` 或 `.env.production`
4. `.env.development.local` 或 `.env.production.local`

## 安全提示

⚠️ **重要**：
- 永远不要将 `.env.local` 或 `.env` 文件提交到 Git
- 所有包含敏感信息的文件都在 `.gitignore` 中
- 使用 `.env.example` 作为模板（不包含真实密钥）

