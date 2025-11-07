# 快速配置指南

## 问题：环境变量显示示例 URL

如果看到警告 `⚠️ 检测到示例 URL`，说明 `.env.local` 文件中的值还没有替换为实际配置。

## 解决步骤（3 分钟）

### 步骤 1：打开 `.env.local` 文件

在项目根目录找到 `.env.local` 文件并打开。

### 步骤 2：获取 Supabase 配置

1. 打开浏览器，访问 [Supabase Dashboard](https://app.supabase.com)
2. 登录并选择您的项目（如果没有项目，先创建一个）
3. 点击左侧菜单的 **Settings** (设置)
4. 点击 **API**
5. 在 **Project URL** 部分，复制 URL（类似：`https://abcdefghijklmnop.supabase.co`）
6. 在 **Project API keys** 部分：
   - 复制 **anon public** key（以 `eyJhbG...` 开头）
   - 复制 **service_role** key（以 `eyJhbG...` 开头，⚠️ 注意保密）

### 步骤 3：更新 `.env.local` 文件

将 `.env.local` 文件中的以下行：

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here
```

替换为实际值（**不要加引号，不要有空格**）：

```env
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTYxNjIzOTAyMiwiZXhwIjoxOTMxODE1MDIyfQ.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiaWF0IjoxNjE2MjM5MDIyLCJleHAiOjE5MzE4MTUwMjJ9.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**重要格式要求**：
- ✅ 正确：`NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co`
- ❌ 错误：`NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"` （不要引号）
- ❌ 错误：`NEXT_PUBLIC_SUPABASE_URL = https://xxx.supabase.co` （等号前后不要空格）
- ❌ 错误：`NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co ` （末尾不要空格）

### 步骤 4：保存文件并重启服务器

1. 保存 `.env.local` 文件
2. 在终端按 `Ctrl+C` 停止当前服务器
3. 重新运行：`npm run dev`

### 步骤 5：验证配置

重启后，查看终端输出。如果配置正确，应该看到：

```
🔍 环境变量调试信息:
  NEXT_PUBLIC_SUPABASE_URL: https://xxx.supabase.co...
  NEXT_PUBLIC_SUPABASE_ANON_KEY: eyJhbGciOiJIUzI1NiIs...
```

**不应该**再看到 `⚠️ 警告: 检测到示例 URL`。

## 常见问题

### Q: 我修改了文件但警告还在？

A: 确保：
1. ✅ 文件已保存
2. ✅ 已重启开发服务器（`npm run dev`）
3. ✅ 值没有引号
4. ✅ 等号前后没有空格
5. ✅ URL 是正确的 Supabase 项目 URL

### Q: 如何确认我的 Supabase URL 是正确的？

A: 在浏览器中访问您的 Supabase URL，应该能看到 Supabase 的欢迎页面或 API 文档。

### Q: 我没有 Supabase 项目怎么办？

A: 
1. 访问 [Supabase](https://supabase.com)
2. 点击 "Start your project"
3. 使用 GitHub 账号登录
4. 创建新项目（免费）
5. 等待项目创建完成（约 2 分钟）
6. 按照步骤 2 获取配置

### Q: 文件位置在哪里？

A: `.env.local` 文件应该在项目根目录，与 `package.json` 文件同级：

```
E:\ai_travel_planner\
├── .env.local          ← 这里
├── package.json
├── next.config.js
└── ...
```

## 下一步

配置好 Supabase 后，还需要：
1. 在 Supabase 控制台执行数据库迁移脚本（`migrations/` 目录）
2. 配置阿里云 DashScope API Key（用于 AI 功能）
3. 配置高德地图 API Key（可选，用于地图功能）

详细说明请查看 [README.md](README.md)。

