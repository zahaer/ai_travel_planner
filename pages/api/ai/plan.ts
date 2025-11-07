import type { NextApiRequest, NextApiResponse } from 'next'
import { callDashScopeAPI, generateTripPlanningPrompt, parseTripPlanResponse } from '@/lib/ai'
import { createTrip, createTripItem } from '@/lib/api'
import { createServerClient } from '@/lib/supabaseClient'
import { geocodeAddress } from '@/lib/geocoding'

interface PlanRequest {
  destination: string
  duration: number
  budget: number
  travelersCount: number
  preferences: Record<string, any>
  startDate?: string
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
    const {
      destination,
      duration,
      budget,
      travelersCount,
      preferences,
      startDate,
    }: PlanRequest = req.body

    // 验证输入
    if (!destination || !duration || !budget) {
      return res.status(400).json({ error: '缺少必要参数' })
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

    // 生成 AI 提示词
    const prompt = generateTripPlanningPrompt(
      destination,
      duration,
      budget,
      travelersCount,
      preferences
    )

    // 获取用户自定义的 AI 配置（如果提供）
    const aiConfig = req.body.aiConfig

    // 调用 AI API
    const aiResponse = await callDashScopeAPI(
      [
        {
          role: 'system',
          content: '你是一个专业的旅行规划助手。你必须严格按照用户要求的 JSON 格式返回结果，不要添加任何额外的文字说明、markdown 标记或注释。只返回纯 JSON 格式的数据。每个行程项必须包含 latitude 和 longitude 坐标字段。',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      'qwen-turbo',
      aiConfig
    )

    // 记录 AI 原始响应（用于调试）
    console.log('AI 原始响应长度:', aiResponse.length)
    console.log('AI 原始响应前500字符:', aiResponse.substring(0, 500))

    // 解析 AI 响应
    const planData = parseTripPlanResponse(aiResponse)
    
    // 验证解析后的数据
    console.log('解析后的行程数据:', {
      summary: planData.summary,
      daysCount: planData.days.length,
      totalItems: planData.days.reduce((sum, day) => sum + day.items.length, 0),
      itemsWithCoords: planData.days.reduce((sum, day) => 
        sum + day.items.filter(item => item.latitude && item.longitude).length, 0
      ),
    })

    // 计算开始日期
    const start = startDate ? new Date(startDate) : new Date()
    const end = new Date(start)
    end.setDate(end.getDate() + duration - 1)

    // 创建行程
    const { data: trip, error: tripError } = await supabase
      .from('trips')
      .insert({
        user_id: user.id,
        title: `${destination} ${duration}日游`,
        destination,
        start_date: start.toISOString().split('T')[0],
        end_date: end.toISOString().split('T')[0],
        duration_days: duration,
        budget: budget,
        estimated_budget: planData.estimated_total_budget,
        travelers_count: travelersCount,
        preferences,
        status: 'planning',
      })
      .select()
      .single()

    if (tripError) {
      throw new Error(`创建行程失败: ${tripError.message}`)
    }

    // 创建行程项（带地理编码）
    const tripItems = []
    for (const day of planData.days) {
      const dayDate = day.date 
        ? new Date(day.date)
        : new Date(start)
      dayDate.setDate(start.getDate() + day.day - 1)

      for (const item of day.items) {
        // 优先使用 AI 返回的坐标
        let latitude: number | null = item.latitude || null
        let longitude: number | null = item.longitude || null

        // 调试：检查坐标
        console.log(`处理行程项: ${item.title}`, {
          hasLatitude: 'latitude' in item,
          latitude: item.latitude,
          latitudeType: typeof item.latitude,
          hasLongitude: 'longitude' in item,
          longitude: item.longitude,
          longitudeType: typeof item.longitude,
        })

        // 如果 AI 没有提供坐标，尝试地理编码获取坐标
        if ((!latitude || !longitude) && (item.address || item.location)) {
          console.log(`⚠️ AI 未提供坐标，尝试地理编码: ${item.title}`)
          // 优先使用详细地址，如果没有则使用地点名称
          const addressToGeocode = item.address || item.location || ''
          // 尝试使用目的地作为城市提示
          const geocodeResult = await geocodeAddress(addressToGeocode, destination)
          
          if (geocodeResult) {
            latitude = geocodeResult.lat
            longitude = geocodeResult.lng
            console.log(`✅ 地理编码成功: ${item.title} - (${latitude}, ${longitude})`)
            // 如果地址为空，使用格式化后的地址
            if (!item.address && geocodeResult.formatted_address) {
              item.address = geocodeResult.formatted_address
            }
          } else {
            console.warn(`❌ 地理编码失败，无法获取坐标: ${item.title}`)
          }
        }

        // 如果仍然没有坐标，记录警告但继续保存（地址信息仍然有用）
        if (!latitude || !longitude) {
          console.warn(`⚠️ 警告: ${item.title} 没有坐标，地图将无法显示此位置`)
        } else {
          console.log(`✅ 坐标已获取: ${item.title} - (${latitude}, ${longitude})`)
        }

        const { data: tripItem, error: itemError } = await supabase
          .from('trip_items')
          .insert({
            trip_id: trip.id,
            day_number: day.day,
            date: dayDate.toISOString().split('T')[0],
            item_type: item.type,
            title: item.title,
            description: item.description,
            location_name: item.location,
            address: item.address,
            latitude: latitude,
            longitude: longitude,
            start_time: item.start_time,
            end_time: item.end_time,
            duration_minutes: item.duration_minutes,
            estimated_cost: item.estimated_cost,
            order_index: item.order,
          })
          .select()
          .single()

        if (!itemError && tripItem) {
          tripItems.push(tripItem)
        } else if (itemError) {
          console.error(`保存行程项失败: ${item.title}`, itemError)
        }

        // 如果进行了地理编码，添加小延迟以避免 API 频率限制
        if (!item.latitude || !item.longitude) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        trip,
        trip_items: tripItems,
        summary: planData.summary,
      },
    })
  } catch (error: any) {
    console.error('行程规划错误:', error)
    return res.status(500).json({
      error: error.message || '生成行程规划失败',
    })
  }
}

