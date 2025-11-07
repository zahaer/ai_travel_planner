import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '@/lib/supabaseClient'
import { getUserProfile } from '@/lib/api'
import VoiceRecorder from '@/components/VoiceRecorder'

export default function NewTripPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [inputMethod, setInputMethod] = useState<'text' | 'voice'>('text')
  const [input, setInput] = useState('')
  const [voiceTranscript, setVoiceTranscript] = useState('')
  const [aiConfig, setAiConfig] = useState<any>(null)

  useEffect(() => {
    loadAIConfig()
  }, [])

  const loadAIConfig = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const profileResult = await getUserProfile(user.id)
        if (profileResult.data?.preferences?.aiConfig) {
          setAiConfig(profileResult.data.preferences.aiConfig)
        }
      }

      // 从本地存储加载（备用）
      const localConfig = localStorage.getItem('ai_config')
      if (localConfig) {
        try {
          const parsed = JSON.parse(localConfig)
          if (parsed.apiKey) {
            setAiConfig(parsed)
          }
        } catch (e) {
          console.error('解析本地 AI 配置失败:', e)
        }
      }
    } catch (err) {
      console.error('加载 AI 配置失败:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }

      const text = inputMethod === 'voice' ? voiceTranscript : input
      if (!text.trim()) {
        setError('请输入旅行需求')
        return
      }

      // 解析用户输入（简单解析，实际可以使用 NLP）
      const destinationMatch = text.match(/去(.+?)[，,]/) || text.match(/去(.+?)$/)
      const durationMatch = text.match(/(\d+)天/)
      const budgetMatch = text.match(/(\d+)[万千]?元/)
      const travelersMatch = text.match(/(\d+)人/)

      const destination = destinationMatch ? destinationMatch[1].trim() : ''
      const duration = durationMatch ? parseInt(durationMatch[1]) : 3
      const budget = budgetMatch ? parseInt(budgetMatch[1]) * (budgetMatch[0].includes('万') ? 10000 : 1) : 5000
      const travelersCount = travelersMatch ? parseInt(travelersMatch[1]) : 1

      if (!destination) {
        setError('请指定旅行目的地')
        return
      }

      // 提取偏好
      const preferences: Record<string, any> = {}
      if (text.includes('美食') || text.includes('吃')) preferences.food = true
      if (text.includes('动漫') || text.includes('二次元')) preferences.anime = true
      if (text.includes('带孩子') || text.includes('儿童')) preferences.family = true
      if (text.includes('购物')) preferences.shopping = true
      if (text.includes('文化') || text.includes('历史')) preferences.culture = true

      // 调用 AI 规划 API
      const token = (await supabase.auth.getSession()).data.session?.access_token
      const response = await fetch('/api/ai/plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          destination,
          duration,
          budget,
          travelersCount,
          preferences,
          aiConfig: aiConfig, // 传递用户配置的 AI 设置
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '生成行程失败')
      }

      // 跳转到行程详情页
      router.push(`/trips/${result.data.trip.id}`)
    } catch (err: any) {
      setError(err.message || '创建行程失败')
    } finally {
      setLoading(false)
    }
  }

  const handleVoiceTranscript = (text: string, isFinal: boolean) => {
    console.log('语音识别结果回调:', { text, isFinal, textLength: text.length })
    
    // 无论是否最终结果，都实时更新显示
    setInput(text)
    
    if (isFinal) {
      // 最终结果，保存到 voiceTranscript
      console.log('收到最终结果，保存:', text)
      setVoiceTranscript(text)
      // 注意：不要自动切换到文字输入模式，让用户可以选择继续录音或提交
    } else {
      // 临时结果，只更新显示，不保存到 voiceTranscript
      console.log('收到临时结果:', text)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">创建新行程</h1>

          {error && (
            <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                输入方式
              </label>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setInputMethod('text')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    inputMethod === 'text'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  文字输入
                </button>
                <button
                  type="button"
                  onClick={() => setInputMethod('voice')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    inputMethod === 'voice'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  语音输入
                </button>
              </div>
            </div>

            {inputMethod === 'voice' ? (
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-800 mb-2">
                    💡 使用提示：
                  </p>
                  <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
                    <li>点击&ldquo;开始录音&rdquo;后，请允许浏览器访问麦克风</li>
                    <li>说话时请清晰、缓慢，确保环境安静</li>
                    <li>识别结果会实时显示在下方文本框中</li>
                    <li>可以随时手动编辑识别结果</li>
                    <li className="text-orange-700 font-medium">⚠️ 注意：Web Speech API 需要连接到 Google 服务器，在中国大陆可能需要 VPN 或代理</li>
                  </ul>
                </div>
                <VoiceRecorder
                  onTranscript={handleVoiceTranscript}
                  onError={(error) => {
                    console.error('语音识别错误:', error)
                    setError(error.message)
                    // 网络错误显示更长时间，其他错误3秒后清除
                    const timeout = error.message.includes('网络') ? 8000 : 3000
                    setTimeout(() => setError(''), timeout)
                  }}
                  continuous={true}
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    识别结果 {input && <span className="text-gray-500 text-xs">(可手动编辑)</span>}
                  </label>
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={4}
                    placeholder={input ? input : "语音识别结果将显示在这里，您也可以手动编辑..."}
                  />
                  {input && (
                    <p className="mt-2 text-sm text-gray-500">
                      已识别 {input.length} 个字符
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  描述您的旅行需求
                </label>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={6}
                  placeholder="例如：我想去日本，5天，预算1万元，喜欢美食和动漫，带孩子"
                  required
                />
                <p className="mt-2 text-sm text-gray-500">
                  请包含：目的地、天数、预算、同行人数、偏好等信息
                </p>
              </div>
            )}

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'AI 正在规划中...' : '生成行程'}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

