import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// 开发环境调试信息
if (process.env.NODE_ENV !== 'production') {
  console.log('🔍 环境变量调试信息:')
  console.log('  NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : '未设置')
  console.log('  NEXT_PUBLIC_SUPABASE_ANON_KEY:', supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : '未设置')
}

if (!supabaseUrl || !supabaseAnonKey) {
  const missing = []
  if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL')
  if (!supabaseAnonKey) missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY')
  
  throw new Error(
    `缺少 Supabase 环境变量: ${missing.join(', ')}\n` +
    `请检查 .env.local 文件（开发环境）或 .env 文件（生产环境）\n` +
    `当前 NEXT_PUBLIC_SUPABASE_URL: ${supabaseUrl || '未设置'}\n` +
    `提示：确保文件在项目根目录，变量名正确，且没有多余的空格或引号`
  )
}

// 检查是否是示例 URL
if (supabaseUrl && supabaseUrl.includes('your-project.supabase.co')) {
  console.error('⚠️  警告: 检测到示例 URL')
  console.error('  当前值:', supabaseUrl)
  console.error('  请检查 .env.local 文件，确保：')
  console.error('  1. 文件在项目根目录（与 package.json 同级）')
  console.error('  2. 变量名正确：NEXT_PUBLIC_SUPABASE_URL')
  console.error('  3. 值没有引号，例如：NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co')
  console.error('  4. 没有多余的空格')
  console.error('  5. 已重启开发服务器（npm run dev）')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

  // 服务端 Supabase 客户端（使用服务角色密钥）
  export function createServerClient() {
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    
    if (!serviceRoleKey || !supabaseUrl) {
      throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY or SUPABASE_URL')
    }
    
    return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

