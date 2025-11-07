import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '@/lib/supabaseClient'
import { getUserProfile, updateUserProfile } from '@/lib/api'

export default function SettingsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [user, setUser] = useState<any>(null)

  const [aiConfig, setAiConfig] = useState({
    apiKey: '',
    baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
    model: 'qwen-turbo',
  })

  const [amapKey, setAmapKey] = useState('')

  useEffect(() => {
    checkUser()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/auth/login')
      return
    }

    setUser(user)
    if (user) {
      loadSettings(user.id)
    }
  }

  const loadSettings = async (userId: string) => {
    try {
      // 从用户配置加载
      const profileResult = await getUserProfile(userId)
      if (profileResult.data) {
        const prefs = profileResult.data.preferences || {}
        
        // 加载 AI 配置
        if (prefs.aiConfig) {
          setAiConfig({
            apiKey: prefs.aiConfig.apiKey || '',
            baseUrl: prefs.aiConfig.baseUrl || 'https://dashscope.aliyuncs.com/api/v1',
            model: prefs.aiConfig.model || 'qwen-turbo',
          })
        }

        // 加载高德地图 Key
        if (prefs.amapKey) {
          setAmapKey(prefs.amapKey)
        }
      }

      // 从本地存储加载（作为备用）
      const localAiConfig = localStorage.getItem('ai_config')
      if (localAiConfig) {
        try {
          const parsed = JSON.parse(localAiConfig)
          if (parsed.apiKey && !aiConfig.apiKey) {
            setAiConfig(prev => ({ ...prev, ...parsed }))
          }
        } catch (e) {
          console.error('解析本地 AI 配置失败:', e)
        }
      }

      const localAmapKey = localStorage.getItem('amap_key')
      if (localAmapKey && !amapKey) {
        setAmapKey(localAmapKey)
      }
    } catch (err: any) {
      console.error('加载设置失败:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      // 保存到用户配置
      if (user) {
        const profileResult = await getUserProfile(user.id)
        const currentPrefs = profileResult.data?.preferences || {}

        await updateUserProfile(user.id, {
          preferences: {
            ...currentPrefs,
            aiConfig: {
              apiKey: aiConfig.apiKey,
              baseUrl: aiConfig.baseUrl,
              model: aiConfig.model,
            },
            amapKey: amapKey,
          },
        })
      }

      // 同时保存到本地存储（作为备用）
      localStorage.setItem('ai_config', JSON.stringify(aiConfig))
      if (amapKey) {
        localStorage.setItem('amap_key', amapKey)
      } else {
        localStorage.removeItem('amap_key')
      }

      setSuccess('设置已保存！')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err: any) {
      setError(err.message || '保存设置失败')
    } finally {
      setSaving(false)
    }
  }

  const handleTestAI = async () => {
    if (!aiConfig.apiKey) {
      setError('请先输入 API Key')
      return
    }

    setError('')
    setSuccess('测试中...')

    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: '你好',
          aiConfig: aiConfig,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || '测试失败')
      }

      setSuccess('✅ API 配置正确，测试成功！')
      setTimeout(() => setSuccess(''), 5000)
    } catch (err: any) {
      setError(`测试失败: ${err.message}`)
      setSuccess('')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">加载中...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="mb-6">
            <button
              onClick={() => router.back()}
              className="text-blue-600 hover:text-blue-700 mb-4 inline-block"
            >
              ← 返回
            </button>
            <h1 className="text-3xl font-bold text-gray-900">设置</h1>
            <p className="text-gray-600 mt-2">配置 API Key 和其他设置</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
              {success}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            {/* AI 配置 */}
            <div className="border-b border-gray-200 pb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                AI 配置（阿里云 DashScope / 通义千问）
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    API Key <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    value={aiConfig.apiKey}
                    onChange={(e) => setAiConfig({ ...aiConfig, apiKey: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="sk-xxxxxxxxxxxxx"
                    required
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    从 <a href="https://dashscope.console.aliyun.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">阿里云 DashScope 控制台</a> 获取
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    API Base URL
                  </label>
                  <input
                    type="text"
                    value={aiConfig.baseUrl}
                    onChange={(e) => setAiConfig({ ...aiConfig, baseUrl: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="https://dashscope.aliyuncs.com/api/v1"
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    <strong>推荐（标准接口）:</strong> <code className="bg-gray-100 px-1 rounded">https://dashscope.aliyuncs.com/api/v1</code>
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    <strong>兼容 OpenAI 接口:</strong> <code className="bg-gray-100 px-1 rounded">https://dashscope.aliyuncs.com/compatible-mode/v1</code>
                  </p>
                  <p className="mt-1 text-xs text-red-600">
                    ⚠️ 注意：只需输入基础 URL，不要包含 /chat/completions 等路径
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    模型名称
                  </label>
                  <select
                    value={aiConfig.model}
                    onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="qwen-turbo">qwen-turbo（快速）</option>
                    <option value="qwen-plus">qwen-plus（增强）</option>
                    <option value="qwen-max">qwen-max（最强）</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleTestAI}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  测试 API 连接
                </button>
              </div>
            </div>

            {/* 高德地图配置 */}
            <div className="border-b border-gray-200 pb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                高德地图配置（可选）
              </h2>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API Key
                </label>
                <input
                  type="text"
                  value={amapKey}
                  onChange={(e) => setAmapKey(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="xxxxxxxxxxxxx"
                />
                <p className="mt-1 text-sm text-gray-500">
                  从 <a href="https://console.amap.com/dev/key/app" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">高德开放平台</a> 获取（Web 端 JS API Key）
                </p>
              </div>
            </div>

            {/* 保存按钮 */}
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? '保存中...' : '保存设置'}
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

          <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h3 className="font-semibold text-yellow-800 mb-2">💡 提示</h3>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• API Key 会加密保存到您的用户配置中</li>
              <li>• 配置会同步到云端，可在多设备间使用</li>
              <li>• 如果未配置，将使用环境变量中的默认值</li>
              <li>• 建议先测试 API 连接，确保配置正确</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

