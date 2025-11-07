// 高德地图反向地理编码工具（根据坐标获取地址）

interface ReverseGeocodeResult {
  formatted_address: string
  province?: string
  city?: string
  district?: string
  address?: string
}

/**
 * 使用高德地图反向地理编码 API 根据经纬度获取地址
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<ReverseGeocodeResult | null> {
  const amapKey = process.env.NEXT_PUBLIC_AMAP_KEY

  if (!amapKey) {
    console.warn('高德地图 API Key 未配置，无法进行反向地理编码')
    return null
  }

  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return null
  }

  try {
    const apiUrl = `https://restapi.amap.com/v3/geocode/regeo?key=${amapKey}&location=${longitude},${latitude}&radius=1000&extensions=all`

    const response = await fetch(apiUrl)

    if (!response.ok) {
      console.error('反向地理编码 API 请求失败:', response.status)
      return null
    }

    const data = await response.json()

    if (data.status === '1' && data.regeocode) {
      const regeocode = data.regeocode
      const addressComponent = regeocode.addressComponent || {}

      return {
        formatted_address: regeocode.formatted_address || '',
        province: addressComponent.province || '',
        city: addressComponent.city || '',
        district: addressComponent.district || '',
        address: regeocode.formatted_address || '',
      }
    } else {
      console.warn('反向地理编码未找到结果:', data.info || '未知错误')
      return null
    }
  } catch (error) {
    console.error('反向地理编码错误:', error)
    return null
  }
}

