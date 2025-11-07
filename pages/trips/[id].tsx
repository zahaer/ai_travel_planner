import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { getTrip, type TripWithItems, createExpense, type Expense } from '@/lib/api'
import MapView from '@/components/MapView'
import Link from 'next/link'

export default function TripDetailPage() {
  const router = useRouter()
  const { id } = router.query
  const [trip, setTrip] = useState<TripWithItems | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showExpenseForm, setShowExpenseForm] = useState(false)
  const [newExpense, setNewExpense] = useState({
    description: '',
    amount: '',
    category: 'other' as Expense['category'],
    expense_date: new Date().toISOString().split('T')[0],
  })

  useEffect(() => {
    if (id) {
      loadTrip()
    }
  }, [id])

  const loadTrip = async () => {
    if (!id || typeof id !== 'string') return

    const result = await getTrip(id)
    if (result.error) {
      setError(result.error)
    } else if (result.data) {
      setTrip(result.data)
    }
    setLoading(false)
  }

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!trip) return

    const result = await createExpense({
      trip_id: trip.id,
      description: newExpense.description,
      amount: parseFloat(newExpense.amount),
      category: newExpense.category,
      expense_date: newExpense.expense_date,
    })

    if (result.error) {
      setError(result.error)
    } else {
      setShowExpenseForm(false)
      setNewExpense({
        description: '',
        amount: '',
        category: 'other',
        expense_date: new Date().toISOString().split('T')[0],
      })
      loadTrip()
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">加载中...</div>
      </div>
    )
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-red-600">{error || '行程不存在'}</div>
      </div>
    )
  }

  // 按天分组行程项
  const itemsByDay = trip.trip_items?.reduce((acc, item) => {
    if (!acc[item.day_number]) {
      acc[item.day_number] = []
    }
    acc[item.day_number].push(item)
    return acc
  }, {} as Record<number, typeof trip.trip_items>) || {}

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 头部 */}
        <div className="mb-6 flex justify-between items-start">
          <div>
            <Link
              href="/"
              className="text-blue-600 hover:text-blue-700 mb-2 inline-block"
            >
              ← 返回行程列表
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">{trip.title}</h1>
            <p className="text-gray-600 mt-2">{trip.destination}</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-600">
              {trip.start_date && new Date(trip.start_date).toLocaleDateString('zh-CN')}
              {trip.end_date && ` - ${new Date(trip.end_date).toLocaleDateString('zh-CN')}`}
            </div>
            <div className="text-sm text-gray-600 mt-1">
              {trip.duration_days} 天 · {trip.travelers_count} 人
            </div>
          </div>
        </div>

        {/* 预算信息 */}
        {trip.budget && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">预算信息</h2>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="text-sm text-gray-600">总预算</div>
                <div className="text-2xl font-bold text-gray-900">
                  ¥{trip.budget.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">已花费</div>
                <div className="text-2xl font-bold text-red-600">
                  ¥{trip.actual_spent.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">剩余预算</div>
                <div className={`text-2xl font-bold ${
                  (trip.budget_remaining || 0) < 0 ? 'text-red-600' : 'text-green-600'
                }`}>
                  ¥{(trip.budget_remaining || 0).toLocaleString()}
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowExpenseForm(!showExpenseForm)}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {showExpenseForm ? '取消' : '+ 添加费用'}
            </button>
            {showExpenseForm && (
              <form onSubmit={handleAddExpense} className="mt-4 p-4 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      描述
                    </label>
                    <input
                      type="text"
                      value={newExpense.description}
                      onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      金额
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={newExpense.amount}
                      onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      类别
                    </label>
                    <select
                      value={newExpense.category}
                      onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value as Expense['category'] })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="transport">交通</option>
                      <option value="accommodation">住宿</option>
                      <option value="food">餐饮</option>
                      <option value="attraction">景点</option>
                      <option value="shopping">购物</option>
                      <option value="other">其他</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      日期
                    </label>
                    <input
                      type="date"
                      value={newExpense.expense_date}
                      onChange={(e) => setNewExpense({ ...newExpense, expense_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  添加
                </button>
              </form>
            )}
          </div>
        )}

        {/* 地图 */}
        {trip.trip_items && trip.trip_items.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">行程地图</h2>
            <MapView tripItems={trip.trip_items} height="400px" />
          </div>
        )}

        {/* 每日行程 */}
        <div className="space-y-6">
          {Object.entries(itemsByDay)
            .sort(([a], [b]) => parseInt(a) - parseInt(b))
            .map(([day, items]) => (
              <div key={day} className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4">第 {day} 天</h2>
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="border-l-4 border-blue-500 pl-4 py-2"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">{item.title}</h3>
                          <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                          {item.location_name && (
                            <p className="text-sm text-gray-500 mt-1">
                              📍 {item.location_name}
                            </p>
                          )}
                          {item.start_time && item.end_time && (
                            <p className="text-sm text-gray-500 mt-1">
                              ⏰ {item.start_time} - {item.end_time}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                            {item.item_type === 'attraction' ? '景点' :
                             item.item_type === 'restaurant' ? '餐厅' :
                             item.item_type === 'hotel' ? '住宿' :
                             item.item_type === 'transport' ? '交通' :
                             item.item_type === 'activity' ? '活动' : '其他'}
                          </span>
                          {item.estimated_cost && (
                            <div className="text-sm text-gray-600 mt-1">
                              ¥{item.estimated_cost}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </div>

        {/* 费用记录 */}
        {trip.expenses && trip.expenses.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mt-6">
            <h2 className="text-xl font-semibold mb-4">费用记录</h2>
            <div className="space-y-2">
              {trip.expenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <div className="font-medium text-gray-900">{expense.description}</div>
                    <div className="text-sm text-gray-500">
                      {expense.category} · {new Date(expense.expense_date).toLocaleDateString('zh-CN')}
                    </div>
                  </div>
                  <div className="text-lg font-semibold text-gray-900">
                    ¥{expense.amount.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

