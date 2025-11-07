import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '@/lib/supabaseClient'
import { getTrips, type Trip } from '@/lib/api'
import Link from 'next/link'

export default function HomePage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)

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
    loadTrips()
  }

  const loadTrips = async () => {
    const result = await getTrips()
    if (result.data) {
      setTrips(result.data)
    }
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/auth/login')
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
      {/* 导航栏 */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-blue-600">AI 旅行规划助手</h1>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/settings"
                className="px-4 py-2 text-sm text-blue-600 hover:text-blue-700"
              >
                设置
              </Link>
              <span className="text-gray-700">{user?.email}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
              >
                退出
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* 主内容 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex justify-between items-center">
          <h2 className="text-3xl font-bold text-gray-900">我的行程</h2>
          <Link
            href="/trips/new"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            + 创建新行程
          </Link>
        </div>

        {trips.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500 text-lg mb-4">还没有行程计划</p>
            <Link
              href="/trips/new"
              className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              创建第一个行程
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.map((trip) => (
              <Link
                key={trip.id}
                href={`/trips/${trip.id}`}
                className="block bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6"
              >
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{trip.title}</h3>
                <p className="text-gray-600 mb-4">{trip.destination}</p>
                <div className="flex justify-between text-sm text-gray-500">
                  <span>
                    {trip.start_date && new Date(trip.start_date).toLocaleDateString('zh-CN')}
                    {trip.end_date && ` - ${new Date(trip.end_date).toLocaleDateString('zh-CN')}`}
                  </span>
                  <span className={`px-2 py-1 rounded ${
                    trip.status === 'planning' ? 'bg-yellow-100 text-yellow-800' :
                    trip.status === 'active' ? 'bg-green-100 text-green-800' :
                    trip.status === 'completed' ? 'bg-gray-100 text-gray-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {trip.status === 'planning' ? '规划中' :
                     trip.status === 'active' ? '进行中' :
                     trip.status === 'completed' ? '已完成' : '已取消'}
                  </span>
                </div>
                {trip.budget && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">预算</span>
                      <span className="font-medium">¥{trip.budget.toLocaleString()}</span>
                    </div>
                    {trip.actual_spent > 0 && (
                      <div className="flex justify-between text-sm mt-1">
                        <span className="text-gray-600">已花费</span>
                        <span className="font-medium">¥{trip.actual_spent.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

