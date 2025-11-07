// 高德地图地理编码工具

interface GeocodeResult {
  lat: number
  lng: number
  formatted_address?: string
}

/**
 * 使用高德地图地理编码 API 将地址转换为经纬度
 */
export async function geocodeAddress(
  address: string,
  city?: string
): Promise<GeocodeResult | null> {
  const amapKey = process.env.NEXT_PUBLIC_AMAP_KEY

  if (!amapKey) {
    console.warn('高德地图 API Key 未配置，无法进行地理编码')
    return null
  }

  if (!address || address.trim() === '') {
    return null
  }

  try {
    // 构建查询参数
    // 对于日本地址，需要特殊处理
    let query = address.trim()
    
    // 如果地址包含日本城市名，尝试添加"日本"前缀
    if (query.includes('大阪') || query.includes('东京') || query.includes('京都') || 
        query.includes('奈良') || query.includes('神户') || query.includes('横滨')) {
      // 已经是日本地址，直接使用
    } else if (city) {
      // 如果有城市参数，组合使用
      query = `${city}${address}`
    }

    const encodedQuery = encodeURIComponent(query)
    const apiUrl = `https://restapi.amap.com/v3/geocode/geo?key=${amapKey}&address=${encodedQuery}`

    console.log('地理编码请求:', { query, apiUrl: apiUrl.substring(0, 100) + '...' })

    // 调用高德地图地理编码 API
    const response = await fetch(apiUrl)

    if (!response.ok) {
      console.error('地理编码 API 请求失败:', response.status, response.statusText)
      return null
    }

    const data = await response.json()
    console.log('地理编码响应:', { status: data.status, count: data.geocodes?.length || 0, info: data.info })

    if (data.status === '1' && data.geocodes && data.geocodes.length > 0) {
      const geocode = data.geocodes[0]
      if (geocode.location) {
        const [lng, lat] = geocode.location.split(',').map(Number)

        console.log('地理编码成功:', { address, lat, lng, formatted: geocode.formatted_address })

        return {
          lat,
          lng,
          formatted_address: geocode.formatted_address,
        }
      } else {
        console.warn('地理编码结果无location字段:', geocode)
        return null
      }
    } else {
      console.warn('地理编码未找到结果:', { address, status: data.status, info: data.info })
      
      // 如果第一次失败，尝试只使用地址的主要部分（去掉详细地址）
      if (query.length > 10) {
        const simplifiedAddress = query.split(/[市区县]/)[0] + (query.match(/[市区县]/)?.[0] || '')
        if (simplifiedAddress !== query) {
          console.log('尝试简化地址:', simplifiedAddress)
          return await geocodeAddress(simplifiedAddress, city)
        }
      }
      
      return null
    }
  } catch (error) {
    console.error('地理编码错误:', error)
    return null
  }
}

/**
 * 批量地理编码（带延迟以避免 API 限制）
 */
export async function geocodeAddresses(
  addresses: Array<{ address: string; city?: string }>,
  delay: number = 100
): Promise<Array<GeocodeResult | null>> {
  const results: Array<GeocodeResult | null> = []

  for (let i = 0; i < addresses.length; i++) {
    const result = await geocodeAddress(addresses[i].address, addresses[i].city)
    results.push(result)

    // 延迟以避免 API 频率限制
    if (i < addresses.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }

  return results
}

