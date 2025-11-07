import { useEffect, useRef, useState } from 'react'
import type { TripItem } from '@/lib/types'

interface MapViewProps {
  tripItems: TripItem[]
  center?: { lat: number; lng: number }
  zoom?: number
  height?: string
}

declare global {
  interface Window {
    AMap: any
  }
}

export default function MapView({
  tripItems,
  center,
  zoom = 13,
  height = '500px',
}: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<any>(null)
  const markersRef = useRef<any[]>([])
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    const amapKey = process.env.NEXT_PUBLIC_AMAP_KEY

    if (!amapKey) {
      console.warn('高德地图 API Key 未配置')
      return
    }

    // 动态加载高德地图 API（包含地理编码插件）
    if (!window.AMap) {
      const script = document.createElement('script')
      script.src = `https://webapi.amap.com/maps?v=2.0&key=${amapKey}&callback=initAMap&plugin=AMap.Geocoder`
      script.async = true
      script.defer = true

      ;(window as any).initAMap = () => {
        initMap()
      }

      document.head.appendChild(script)
    } else {
      initMap()
    }

    return () => {
      // 清理地图实例
      if (mapInstanceRef.current) {
        mapInstanceRef.current.destroy()
        mapInstanceRef.current = null
      }
      markersRef.current = []
    }
  }, [tripItems]) // 当 tripItems 变化时重新初始化

  const initMap = () => {
    if (!mapRef.current || !window.AMap) {
      console.warn('地图容器或 AMap 未准备好')
      return
    }

    // 如果地图已存在，先销毁
    if (mapInstanceRef.current) {
      mapInstanceRef.current.destroy()
      mapInstanceRef.current = null
    }

    // 确定地图中心点
    let mapCenter: [number, number] = [116.397428, 39.90923] // 默认北京
    let defaultZoom = zoom

    if (center) {
      mapCenter = [center.lng, center.lat]
    } else if (tripItems && tripItems.length > 0) {
      // 查找有坐标的行程项
      const itemsWithLocation = tripItems.filter(
        (item) => item.latitude && item.longitude
      )
      
      console.log('行程项总数:', tripItems.length, '有坐标的项:', itemsWithLocation.length)
      
      if (itemsWithLocation.length > 0) {
        const avgLat =
          itemsWithLocation.reduce((sum, item) => sum + (item.latitude || 0), 0) /
          itemsWithLocation.length
        const avgLng =
          itemsWithLocation.reduce((sum, item) => sum + (item.longitude || 0), 0) /
          itemsWithLocation.length
        mapCenter = [avgLng, avgLat]
        console.log('地图中心点设置为:', mapCenter)
        
        // 如果有多个点，使用较小的缩放级别
        if (itemsWithLocation.length > 1) {
          defaultZoom = 12
        }
      } else {
        console.warn('没有找到有坐标的行程项，使用默认中心点')
      }
    }

    // 创建地图实例
    const map = new window.AMap.Map(mapRef.current, {
      zoom: defaultZoom,
      center: mapCenter,
      viewMode: '3D',
    })

    mapInstanceRef.current = map
    setIsLoaded(true)

    // 延迟添加标记点，确保地图完全加载
    setTimeout(() => {
      updateMarkers()
    }, 100)
  }

  const updateMarkers = async () => {
    if (!mapInstanceRef.current || !isLoaded) return

    // 清除现有标记
    markersRef.current.forEach((marker) => {
      mapInstanceRef.current.remove(marker)
    })
    markersRef.current = []

    // 动态加载地理编码服务（如果需要）
    if (!window.AMap.Geocoder) {
      // 如果还没有加载地理编码插件，先加载
      window.AMap.plugin('AMap.Geocoder', () => {
        updateMarkersWithGeocoding()
      })
    } else {
      updateMarkersWithGeocoding()
    }
  }

  const updateMarkersWithGeocoding = async () => {
    if (!mapInstanceRef.current || !isLoaded) {
      console.warn('地图未准备好，无法添加标记')
      return
    }

    if (!tripItems || tripItems.length === 0) {
      console.warn('没有行程项可显示')
      return
    }

    console.log('开始添加地图标记，行程项数量:', tripItems.length)

    const geocoder = window.AMap.Geocoder ? new window.AMap.Geocoder() : null

    // 处理每个行程项
    for (let index = 0; index < tripItems.length; index++) {
      const item = tripItems[index]
      let position: [number, number] | null = null

      // 如果已有坐标，直接使用
      if (item.latitude && item.longitude) {
        position = [item.longitude, item.latitude]
        console.log(`使用已有坐标: ${item.title}`, position)
      } else if (item.address || item.location_name) {
        // 如果没有坐标但有地址，尝试地理编码
        const address = item.address || item.location_name || ''
        console.log(`尝试地理编码: ${item.title} - ${address}`)
        
        // 优先使用 REST API（更可靠）
        try {
          const amapKey = process.env.NEXT_PUBLIC_AMAP_KEY
          if (amapKey) {
            // 对于日本地址，尝试不同的查询方式
            let queries = [address]
            
            // 如果地址包含日本城市，尝试添加"日本"前缀
            if (address.includes('大阪') || address.includes('东京') || address.includes('京都')) {
              // 尝试只使用主要地名（去掉详细地址）
              const mainLocation = address.split(/[市区县]/)[0] || address.split(' ')[0]
              if (mainLocation && mainLocation !== address) {
                queries.push(mainLocation)
              }
              // 尝试添加"日本"前缀
              queries.push(`日本${address}`)
            }
            
            // 尝试每个查询
            for (const query of queries) {
              const encodedAddress = encodeURIComponent(query)
              const apiUrl = `https://restapi.amap.com/v3/geocode/geo?key=${amapKey}&address=${encodedAddress}`
              
              try {
                const response = await fetch(apiUrl)
                const data = await response.json()
                
                if (data.status === '1' && data.geocodes && data.geocodes.length > 0) {
                  const geocode = data.geocodes[0]
                  if (geocode.location) {
                    const [lng, lat] = geocode.location.split(',').map(Number)
                    position = [lng, lat]
                    console.log(`REST API 地理编码成功: ${item.title}`, position, `(查询: ${query})`)
                    break // 成功则跳出循环
                  }
                }
              } catch (fetchError) {
                console.warn(`REST API 请求失败 (${query}):`, fetchError)
              }
            }
            
            if (!position) {
              console.warn(`所有 REST API 查询都失败: ${item.title}`)
            }
          }
        } catch (error) {
          console.warn(`REST API 地理编码异常 (${item.title}):`, error)
        }
        
        // 如果 REST API 失败，尝试使用 JS API 的地理编码器（备用）
        if (!position && geocoder) {
          try {
            await new Promise<void>((resolve) => {
              const timeout = setTimeout(() => {
                console.warn(`地理编码超时: ${item.title}`)
                resolve()
              }, 5000) // 5秒超时
              
              geocoder.getLocation(address, (status: string, result: any) => {
                clearTimeout(timeout)
                console.log(`地理编码回调 - ${item.title}:`, { status, hasResult: !!result })
                
                if (status === 'complete' && result && result.geocodes && result.geocodes.length > 0) {
                  const geocode = result.geocodes[0]
                  if (geocode.location) {
                    const [lng, lat] = geocode.location.split(',').map(Number)
                    position = [lng, lat]
                    console.log(`JS API 地理编码成功: ${item.title}`, position)
                  } else {
                    console.warn(`地理编码结果无location: ${item.title}`)
                  }
                } else {
                  const errorMsg = result?.info || result?.message || '未知错误'
                  console.warn(`JS API 地理编码失败: ${item.title} - ${errorMsg}`)
                }
                resolve()
              })
            })
          } catch (error) {
            console.warn(`JS API 地理编码异常 (${item.title}):`, error)
          }
        }
      } else {
        console.warn(`跳过 ${item.title}: 没有坐标和地址`)
      }

      // 如果有坐标，添加标记
      if (position) {
        try {
          const marker = new window.AMap.Marker({
            position: position,
            title: item.title,
            label: {
              content: `${index + 1}. ${item.title}`,
              direction: 'right',
            },
          })

          marker.setMap(mapInstanceRef.current)
          markersRef.current.push(marker)

          // 添加信息窗口
          const infoWindow = new window.AMap.InfoWindow({
            content: `
              <div style="padding: 10px; min-width: 200px;">
                <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: bold;">${item.title}</h3>
                ${item.description ? `<p style="margin: 4px 0; color: #666; font-size: 14px;">${item.description}</p>` : ''}
                ${item.address ? `<p style="margin: 4px 0; color: #999; font-size: 12px;">📍 ${item.address}</p>` : ''}
                ${item.location_name && item.location_name !== item.address ? `<p style="margin: 4px 0; color: #999; font-size: 12px;">${item.location_name}</p>` : ''}
                ${item.start_time && item.end_time ? `<p style="margin: 4px 0; color: #666; font-size: 12px;">⏰ ${item.start_time} - ${item.end_time}</p>` : ''}
              </div>
            `,
            offset: new window.AMap.Pixel(0, -30),
          })

          marker.on('click', () => {
            infoWindow.open(mapInstanceRef.current, marker.getPosition())
          })
          
          console.log(`成功添加标记: ${item.title}`)
        } catch (error) {
          console.error(`添加标记失败 (${item.title}):`, error)
        }
      }
    }

    console.log(`总共添加了 ${markersRef.current.length} 个标记`)

    // 如果有多个点，自动调整视野
    if (markersRef.current.length > 1) {
      const bounds = new window.AMap.Bounds()
      markersRef.current.forEach((marker) => {
        bounds.extend(marker.getPosition())
      })
      mapInstanceRef.current.setBounds(bounds)
      console.log('已调整地图视野以包含所有标记')
    } else if (markersRef.current.length === 1) {
      // 如果只有一个点，居中显示并设置合适的缩放级别
      mapInstanceRef.current.setCenter(markersRef.current[0].getPosition())
      mapInstanceRef.current.setZoom(15)
      console.log('已居中显示单个标记')
    } else {
      console.warn('没有成功添加任何标记')
    }
  }

  useEffect(() => {
    if (isLoaded) {
      updateMarkers()
    }
  }, [tripItems, isLoaded])

  if (!process.env.NEXT_PUBLIC_AMAP_KEY) {
    return (
      <div
        className="flex items-center justify-center bg-gray-100 rounded-lg"
        style={{ height }}
      >
        <p className="text-gray-500">高德地图 API Key 未配置</p>
      </div>
    )
  }

  return (
    <div
      ref={mapRef}
      className="w-full rounded-lg overflow-hidden border border-gray-200"
      style={{ height }}
    />
  )
}

