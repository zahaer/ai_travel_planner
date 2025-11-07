# 架构设计文档

## 系统架构

### 前端架构

- **框架**: Next.js 14 (App Router)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **状态管理**: React Hooks + SWR
- **地图**: 高德地图 API
- **语音识别**: Web Speech API (浏览器原生)

### 后端架构

- **API**: Next.js API Routes
- **数据库**: Supabase (PostgreSQL)
- **认证**: Supabase Auth
- **AI 服务**: 阿里云 DashScope (通义千问)

## 数据库设计

### 表结构

1. **user_profiles** - 用户配置表
   - 扩展 Supabase auth.users
   - 存储用户偏好和配置

2. **trips** - 行程表
   - 存储行程基本信息
   - 包含预算、日期、状态等

3. **trip_items** - 行程项表
   - 存储每天的行程安排
   - 包含地点、时间、费用等

4. **expenses** - 费用记录表
   - 记录实际花费
   - 自动更新行程预算

### 数据关系

```
users (auth.users)
  └── user_profiles (1:1)
  └── trips (1:N)
      ├── trip_items (1:N)
      └── expenses (1:N)
```

### 安全策略

- 使用 Row Level Security (RLS)
- 用户只能访问自己的数据
- 服务端使用 Service Role Key 进行管理操作

## API 设计

### AI 相关 API

- `POST /api/ai/plan` - 生成行程规划
- `POST /api/ai/chat` - AI 聊天对话

### 数据 API

- 通过 Supabase 客户端直接访问数据库
- 使用 RLS 策略保证数据安全

## 功能模块

### 1. 用户认证

- 注册/登录页面
- 基于 Supabase Auth
- 自动创建用户配置

### 2. 行程规划

- 文字/语音输入
- AI 自动生成行程
- 解析并存储到数据库

### 3. 地图可视化

- 高德地图集成
- 显示行程地点
- 标记和信息窗口

### 4. 预算管理

- 自动计算预算剩余
- 费用记录和分类
- 实时更新

### 5. 语音识别

- Web Speech API (主要)
- 科大讯飞 API (备用)
- 实时转录

## 部署架构

### Docker 容器化

- 多阶段构建
- 优化镜像大小
- 健康检查

### CI/CD

- GitHub Actions
- 自动构建和推送
- 阿里云镜像仓库

## 安全考虑

1. **API Key 管理**
   - 环境变量配置
   - 不在代码中硬编码
   - 使用 .env 文件

2. **数据安全**
   - RLS 策略
   - 服务端验证
   - HTTPS 传输

3. **认证安全**
   - Supabase Auth
   - JWT Token
   - 会话管理

## 性能优化

1. **前端优化**
   - Next.js 自动代码分割
   - 图片优化
   - 静态资源缓存

2. **数据库优化**
   - 索引优化
   - 查询优化
   - 连接池

3. **API 优化**
   - 请求缓存
   - 错误重试
   - 超时处理

## 扩展性

1. **水平扩展**
   - 无状态 API
   - 数据库连接池
   - 负载均衡

2. **功能扩展**
   - 模块化设计
   - 插件机制
   - API 版本控制

