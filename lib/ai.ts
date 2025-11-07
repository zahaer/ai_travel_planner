// 阿里云 DashScope API 客户端

interface DashScopeMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface DashScopeResponse {
  output: {
    choices: Array<{
      message: {
        role: string
        content: string
      }
    }>
  }
  usage: {
    total_tokens: number
  }
}

export interface AIConfig {
  apiKey?: string
  baseUrl?: string
  model?: string
}

export async function callDashScopeAPI(
  messages: DashScopeMessage[],
  model: string = 'qwen-turbo',
  config?: AIConfig
): Promise<string> {
  // 优先使用传入的配置，否则使用环境变量
  const apiKey = config?.apiKey || process.env.DASHSCOPE_API_KEY
  const baseUrl = config?.baseUrl || process.env.DASHSCOPE_BASE_URL || 'https://dashscope.aliyuncs.com/api/v1'
  const useModel = config?.model || model

  if (!apiKey) {
    throw new Error('DashScope API Key 未配置，请在设置页面配置 API Key')
  }

  // 构建正确的 API 端点
  // 清理 baseUrl（移除末尾的斜杠）
  const cleanBaseUrl = baseUrl.trim().replace(/\/+$/, '')
  
  let apiEndpoint = ''
  let useOpenAIFormat = false
  
  // 判断使用哪种接口格式
  if (cleanBaseUrl.includes('/compatible-mode/v1')) {
    // 兼容 OpenAI 的接口
    useOpenAIFormat = true
    // 如果已经包含 /chat/completions，直接使用
    if (cleanBaseUrl.includes('/chat/completions')) {
      apiEndpoint = cleanBaseUrl
    } else {
      apiEndpoint = `${cleanBaseUrl}/chat/completions`
    }
  } else if (cleanBaseUrl.includes('/services/aigc/text-generation/generation')) {
    // 已经包含完整路径
    apiEndpoint = cleanBaseUrl
  } else if (cleanBaseUrl.includes('/api/v1')) {
    // 标准 DashScope API
    apiEndpoint = `${cleanBaseUrl}/services/aigc/text-generation/generation`
  } else {
    // 默认使用标准 DashScope API
    apiEndpoint = `${cleanBaseUrl}/api/v1/services/aigc/text-generation/generation`
  }
  
  console.log('🔍 API 调用信息:', {
    baseUrl: cleanBaseUrl,
    apiEndpoint,
    useOpenAIFormat,
    model: useModel,
  })

  // 根据接口类型构建请求体
  let requestBody: any
  
  if (useOpenAIFormat) {
    // 兼容 OpenAI 的接口格式
    requestBody = {
      model: useModel,
      messages: messages,
      temperature: 0.1, // 进一步降低温度以确保格式一致性
      max_tokens: 6000, // 增加最大 token 数以支持更长的行程和坐标信息
    }
  } else {
    // 标准 DashScope API 格式
    requestBody = {
      model: useModel,
      input: {
        messages,
      },
      parameters: {
        temperature: 0.1, // 进一步降低温度以确保格式一致性
        max_tokens: 6000, // 增加最大 token 数以支持更长的行程和坐标信息
      },
    }
  }

  const response = await fetch(apiEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'X-DashScope-SSE': 'disable',
    },
    body: JSON.stringify(requestBody),
  })

  if (!response.ok) {
    const errorText = await response.text()
    let errorMessage = `DashScope API 错误: ${response.status}`
    try {
      const errorJson = JSON.parse(errorText)
      errorMessage += ` - ${errorJson.message || errorJson.code || errorText}`
    } catch {
      errorMessage += ` - ${errorText}`
    }
    throw new Error(errorMessage)
  }

  const data: DashScopeResponse = await response.json()
  
  // 调试：记录响应结构
  console.log('DashScope API 响应结构:', {
    hasOutput: !!data.output,
    hasChoices: !!data.output?.choices,
    choicesLength: data.output?.choices?.length || 0,
    firstChoiceHasMessage: !!data.output?.choices?.[0]?.message,
    firstChoiceHasContent: !!data.output?.choices?.[0]?.message?.content,
  })
  
  // 兼容不同的响应格式
  let content = ''
  if (data.output?.choices?.[0]?.message?.content) {
    content = data.output.choices[0].message.content
  } else if ((data as any).choices?.[0]?.message?.content) {
    content = (data as any).choices[0].message.content
  } else {
    console.error('无法解析 AI 响应格式，完整响应:', JSON.stringify(data).substring(0, 500))
    throw new Error('无法解析 AI 响应格式')
  }
  
  // 检查响应中是否包含坐标字段
  if (content.includes('latitude') && content.includes('longitude')) {
    console.log('✅ AI 响应中包含坐标字段')
  } else {
    console.warn('⚠️ AI 响应中可能缺少坐标字段')
    console.log('响应内容预览:', content.substring(0, 1000))
  }
  
  return content
}

// 生成行程规划的提示词
export function generateTripPlanningPrompt(
  destination: string,
  duration: number,
  budget: number,
  travelersCount: number,
  preferences: Record<string, any>
): string {
  const prefText = Object.entries(preferences)
    .map(([key, value]) => `${key}: ${value}`)
    .join(', ')

  return `你是一个专业的旅行规划助手。请为我规划一次${duration}天的${destination}旅行。

【旅行需求】
- 目的地：${destination}
- 旅行天数：${duration}天
- 总预算：${budget}元
- 同行人数：${travelersCount}人
- 旅行偏好：${prefText || '无特殊偏好'}

【规划要求】
1. 生成${duration}天的详细行程安排
2. 每天包含多个行程项：景点、餐厅、住宿、交通、活动等
3. 每个行程项需要包含：名称、描述、地点、地址、经纬度坐标、时间、费用
4. 确保总预算不超过${budget}元
5. 行程要合理，考虑地理位置和交通时间
6. **极其重要**：每个行程项必须包含 latitude（纬度）和 longitude（经度）两个数字字段，这是必需的，不能省略！

【输出格式要求】
请严格按照以下 JSON 格式返回，不要添加任何其他文字说明，不要使用 markdown 代码块，直接返回纯 JSON：

{
  "summary": "行程总览描述（50字以内）",
  "estimated_total_budget": ${budget},
  "days": [
    {
      "day": 1,
      "date": null,
      "items": [
        {
          "type": "attraction",
          "title": "景点名称",
          "description": "景点描述",
          "location": "地点名称",
          "address": "详细地址",
          "latitude": 35.6762,
          "longitude": 139.6503,
          "start_time": "09:00",
          "end_time": "12:00",
          "duration_minutes": 180,
          "estimated_cost": 100,
          "order": 1
        }
      ]
    }
  ]
}

【重要提示】
1. 必须返回有效的 JSON 格式
2. 所有字符串值必须用双引号包裹
3. 数字值不要加引号（包括 latitude 和 longitude）
4. 不要有尾随逗号
5. 不要有注释
6. 确保 JSON 格式完全正确，可以直接被 JSON.parse() 解析
7. type 字段只能是：attraction、restaurant、hotel、transport、activity、other 之一
8. **坐标字段是必需的，绝对不能省略**：
   - 每个 items 数组中的每个对象都必须包含 latitude 和 longitude 字段
   - latitude: 纬度（-90 到 90 之间的数字，例如：35.6762）
   - longitude: 经度（-180 到 180 之间的数字，例如：139.6503）
   - 坐标必须准确，用于在地图上标记位置
   - 如果不知道确切坐标，请使用该地点的大致坐标：
     * 东京塔：35.6586, 139.7454
     * 浅草寺：35.7148, 139.7967
     * 大阪城：34.6873, 135.5262
     * 京都清水寺：34.9949, 135.7850
   - 即使是不知名的地点，也要提供该城市的大致坐标
9. 其他字段如果某个字段没有值，使用 null 或空字符串，但 latitude 和 longitude 绝对不能为 null，必须是数字！

【再次强调】
- latitude 和 longitude 是每个行程项的必需字段
- 这两个字段必须是数字类型，不能是字符串
- 如果缺少这两个字段，系统将无法在地图上显示位置
- 请确保每个 items 数组中的每个对象都包含这两个字段

示例（正确的格式）：
{
  "type": "attraction",
  "title": "东京塔",
  "latitude": 35.6586,
  "longitude": 139.7454,
  ...
}

现在请开始规划行程，只返回 JSON，不要其他内容。`
}

// 清理和修复 JSON 字符串
function cleanJSONString(jsonStr: string): string {
  let cleaned = jsonStr.trim()
  
  // 移除 markdown 代码块标记
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '')
  cleaned = cleaned.replace(/\s*```$/i, '')
  
  // 移除可能的注释（单行和多行）
  cleaned = cleaned.replace(/\/\/.*$/gm, '')
  cleaned = cleaned.replace(/\/\*[\s\S]*?\*\//g, '')
  
  // 查找 JSON 对象（从第一个 { 到最后一个 }）
  const firstBrace = cleaned.indexOf('{')
  const lastBrace = cleaned.lastIndexOf('}')
  
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1)
  }
  
  // 修复常见的 JSON 格式问题
  // 1. 移除尾随逗号（在 } 或 ] 之前，但要小心字符串中的逗号）
  // 使用更精确的正则表达式，避免匹配字符串内的逗号
  let inString = false
  let escapeNext = false
  let result = ''
  
  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i]
    
    if (escapeNext) {
      result += char
      escapeNext = false
      continue
    }
    
    if (char === '\\') {
      escapeNext = true
      result += char
      continue
    }
    
    if (char === '"') {
      inString = !inString
      result += char
      continue
    }
    
    if (!inString && char === ',' && i < cleaned.length - 1) {
      // 检查逗号后面是否是 } 或 ]
      const nextNonWhitespace = cleaned.substring(i + 1).match(/\S/)
      if (nextNonWhitespace && (nextNonWhitespace[0] === '}' || nextNonWhitespace[0] === ']')) {
        // 跳过这个尾随逗号
        continue
      }
    }
    
    result += char
  }
  
  cleaned = result
  
  // 2. 确保所有键都用双引号包裹（但要注意字符串值中的键）
  // 这个需要更复杂的处理，先跳过
  
  return cleaned.trim()
}

// 解析 AI 返回的行程数据
export function parseTripPlanResponse(response: string): {
  summary: string
  estimated_total_budget: number
  days: Array<{
    day: number
    date: string | null
    items: Array<{
      type: string
      title: string
      description: string
      location: string
      address: string
      latitude: number
      longitude: number
      start_time: string
      end_time: string
      duration_minutes: number
      estimated_cost: number
      order: number
    }>
  }>
} {
  try {
    // 清理响应文本
    let cleanedResponse = cleanJSONString(response)
    
    // 尝试解析 JSON
    let parsed: any
    try {
      parsed = JSON.parse(cleanedResponse)
    } catch (parseError: any) {
      // 如果解析失败，尝试更激进的清理
      console.warn('首次 JSON 解析失败，尝试修复...', parseError.message)
      
      // 尝试提取 JSON 对象部分
      const jsonMatch = cleanedResponse.match(/(\{[\s\S]*\})/)
      if (jsonMatch) {
        cleanedResponse = cleanJSONString(jsonMatch[1])
        parsed = JSON.parse(cleanedResponse)
      } else {
        throw new Error(`无法从响应中提取 JSON: ${parseError.message}`)
      }
    }
    
    // 验证必需字段
    if (!parsed.summary || typeof parsed.estimated_total_budget !== 'number' || !Array.isArray(parsed.days)) {
      throw new Error('JSON 格式不完整：缺少必需字段 (summary, estimated_total_budget, days)')
    }
    
    // 验证和清理 days 数组
    const validatedDays = parsed.days.map((day: any, dayIndex: number) => {
      if (!day.day || !Array.isArray(day.items)) {
        throw new Error(`第 ${dayIndex + 1} 天的数据格式不正确`)
      }
      
      // 验证和清理 items
      const validatedItems = day.items.map((item: any, itemIndex: number) => {
        // 调试：记录原始数据
        console.log(`解析项目 ${itemIndex + 1}:`, {
          title: item.title,
          hasLatitude: 'latitude' in item,
          latitude: item.latitude,
          latitudeType: typeof item.latitude,
          hasLongitude: 'longitude' in item,
          longitude: item.longitude,
          longitudeType: typeof item.longitude,
        })
        
        // 确保所有必需字段存在
        let latitude = item.latitude
        let longitude = item.longitude
        
        // 处理字符串类型的坐标（可能被错误地解析为字符串）
        if (typeof latitude === 'string') {
          latitude = parseFloat(latitude)
          console.log(`坐标 latitude 从字符串转换为数字: ${item.latitude} -> ${latitude}`)
        }
        if (typeof longitude === 'string') {
          longitude = parseFloat(longitude)
          console.log(`坐标 longitude 从字符串转换为数字: ${item.longitude} -> ${longitude}`)
        }
        
        // 验证坐标
        if (typeof latitude !== 'number' || isNaN(latitude) || typeof longitude !== 'number' || isNaN(longitude)) {
          console.error(`❌ 项目 "${item.title || itemIndex + 1}" 缺少有效坐标！`, {
            latitude,
            longitude,
            latitudeType: typeof latitude,
            longitudeType: typeof longitude,
            rawItem: JSON.stringify(item).substring(0, 200),
          })
          // 如果坐标无效，标记为 null（后续会尝试地理编码）
          latitude = null
          longitude = null
        }
        
        // 验证坐标范围
        if (latitude !== null && (latitude < -90 || latitude > 90)) {
          console.warn(`项目 ${item.title || itemIndex + 1} 纬度超出范围: ${latitude}`)
          latitude = null
        }
        if (longitude !== null && (longitude < -180 || longitude > 180)) {
          console.warn(`项目 ${item.title || itemIndex + 1} 经度超出范围: ${longitude}`)
          longitude = null
        }
        
        if (latitude !== null && longitude !== null) {
          console.log(`✅ 项目 "${item.title}" 坐标有效: (${latitude}, ${longitude})`)
        }
        
        const validatedItem = {
          type: item.type || 'other',
          title: item.title || `项目 ${itemIndex + 1}`,
          description: item.description || '',
          location: item.location || '',
          address: item.address || '',
          latitude: latitude,
          longitude: longitude,
          start_time: item.start_time || '09:00',
          end_time: item.end_time || '12:00',
          duration_minutes: item.duration_minutes || 180,
          estimated_cost: item.estimated_cost || 0,
          order: item.order || itemIndex + 1,
        }
        
        // 验证 type 字段
        const validTypes = ['attraction', 'restaurant', 'hotel', 'transport', 'activity', 'other']
        if (!validTypes.includes(validatedItem.type)) {
          validatedItem.type = 'other'
        }
        
        return validatedItem
      })
      
      return {
        day: day.day,
        date: day.date || null,
        items: validatedItems,
      }
    })
    
    return {
      summary: parsed.summary,
      estimated_total_budget: parsed.estimated_total_budget,
      days: validatedDays,
    }
  } catch (error: any) {
    console.error('解析行程规划响应失败:', error)
    console.error('原始响应:', response.substring(0, 500))
    
    // 提供更详细的错误信息
    let errorMessage = `解析行程规划响应失败: ${error.message}`
    if (error.message.includes('position')) {
      errorMessage += '\n提示：AI 返回的 JSON 格式可能有语法错误，请检查是否有：'
      errorMessage += '\n- 尾随逗号'
      errorMessage += '\n- 缺少引号'
      errorMessage += '\n- 特殊字符未转义'
      errorMessage += '\n- 数组或对象格式不正确'
    }
    
    throw new Error(errorMessage)
  }
}

