import type { NextApiRequest, NextApiResponse } from 'next'
import { callDashScopeAPI } from '@/lib/ai'
import { createServerClient } from '@/lib/supabaseClient'

interface ChatRequest {
  message: string
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>
  context?: {
    tripId?: string
    currentDay?: number
  }
  aiConfig?: {
    apiKey?: string
    baseUrl?: string
    model?: string
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: '方法不允许' })
  }

  try {
    const { message, conversationHistory = [], context }: ChatRequest = req.body

    if (!message) {
      return res.status(400).json({ error: '消息内容不能为空' })
    }

    // 获取用户信息
    const supabase = createServerClient()
    const authHeader = req.headers.authorization
    if (!authHeader) {
      return res.status(401).json({ error: '未授权' })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return res.status(401).json({ error: '认证失败' })
    }

    // 构建上下文信息
    let systemPrompt = '你是一个专业的旅行助手，可以帮助用户规划行程、回答旅行相关问题、提供旅行建议等。'
    
    if (context?.tripId) {
      // 可以在这里加载行程信息作为上下文
      systemPrompt += ` 用户当前正在查看行程 ID: ${context.tripId}。`
    }

    // 构建消息历史
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...conversationHistory,
      { role: 'user' as const, content: message },
    ]

    // 获取用户自定义的 AI 配置（如果提供）
    const aiConfig = req.body.aiConfig

    // 调用 AI API
    const response = await callDashScopeAPI(messages, 'qwen-turbo', aiConfig)

    return res.status(200).json({
      success: true,
      data: {
        message: response,
      },
    })
  } catch (error: any) {
    console.error('AI 聊天错误:', error)
    return res.status(500).json({
      error: error.message || 'AI 响应失败',
    })
  }
}

