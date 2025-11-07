import { supabase } from './supabaseClient'
import type { Trip, TripItem, Expense, UserProfile, TripWithItems } from './types'

// 重新导出类型，方便使用
export type { Trip, TripItem, Expense, UserProfile, TripWithItems }

// API 响应类型
export interface ApiResponse<T> {
  data?: T
  error?: string
}

// ============ 用户相关 ============

export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return null
  return user
}

export async function getUserProfile(userId: string): Promise<ApiResponse<UserProfile>> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) {
    return { error: error.message }
  }
  return { data: data as UserProfile }
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<ApiResponse<UserProfile>> {
  const { data, error } = await supabase
    .from('user_profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }
  return { data: data as UserProfile }
}

// ============ 行程相关 ============

export async function getTrips(): Promise<ApiResponse<Trip[]>> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: '未登录' }
  }

  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message }
  }
  return { data: data as Trip[] }
}

export async function getTrip(tripId: string): Promise<ApiResponse<TripWithItems>> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: '未登录' }
  }

  const { data: trip, error: tripError } = await supabase
    .from('trips')
    .select('*')
    .eq('id', tripId)
    .eq('user_id', user.id)
    .single()

  if (tripError) {
    return { error: tripError.message }
  }

  // 获取行程项
  const { data: items } = await supabase
    .from('trip_items')
    .select('*')
    .eq('trip_id', tripId)
    .order('day_number', { ascending: true })
    .order('order_index', { ascending: true })

  // 获取费用
  const { data: expenses } = await supabase
    .from('expenses')
    .select('*')
    .eq('trip_id', tripId)
    .order('expense_date', { ascending: false })

  return {
    data: {
      ...trip,
      trip_items: items || [],
      expenses: expenses || [],
    } as TripWithItems,
  }
}

export async function createTrip(trip: Partial<Trip>): Promise<ApiResponse<Trip>> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: '未登录' }
  }

  const { data, error } = await supabase
    .from('trips')
    .insert({
      ...trip,
      user_id: user.id,
    })
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }
  return { data: data as Trip }
}

export async function updateTrip(
  tripId: string,
  updates: Partial<Trip>
): Promise<ApiResponse<Trip>> {
  const { data, error } = await supabase
    .from('trips')
    .update(updates)
    .eq('id', tripId)
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }
  return { data: data as Trip }
}

export async function deleteTrip(tripId: string): Promise<ApiResponse<void>> {
  const { error } = await supabase
    .from('trips')
    .delete()
    .eq('id', tripId)

  if (error) {
    return { error: error.message }
  }
  return {}
}

// ============ 行程项相关 ============

export async function getTripItems(tripId: string): Promise<ApiResponse<TripItem[]>> {
  const { data, error } = await supabase
    .from('trip_items')
    .select('*')
    .eq('trip_id', tripId)
    .order('day_number', { ascending: true })
    .order('order_index', { ascending: true })

  if (error) {
    return { error: error.message }
  }
  return { data: data as TripItem[] }
}

export async function createTripItem(item: Partial<TripItem>): Promise<ApiResponse<TripItem>> {
  const { data, error } = await supabase
    .from('trip_items')
    .insert(item)
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }
  return { data: data as TripItem }
}

export async function updateTripItem(
  itemId: string,
  updates: Partial<TripItem>
): Promise<ApiResponse<TripItem>> {
  const { data, error } = await supabase
    .from('trip_items')
    .update(updates)
    .eq('id', itemId)
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }
  return { data: data as TripItem }
}

export async function deleteTripItem(itemId: string): Promise<ApiResponse<void>> {
  const { error } = await supabase
    .from('trip_items')
    .delete()
    .eq('id', itemId)

  if (error) {
    return { error: error.message }
  }
  return {}
}

// ============ 费用相关 ============

export async function getExpenses(tripId: string): Promise<ApiResponse<Expense[]>> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('trip_id', tripId)
    .order('expense_date', { ascending: false })

  if (error) {
    return { error: error.message }
  }
  return { data: data as Expense[] }
}

export async function createExpense(expense: Partial<Expense>): Promise<ApiResponse<Expense>> {
  const { data, error } = await supabase
    .from('expenses')
    .insert(expense)
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }
  return { data: data as Expense }
}

export async function updateExpense(
  expenseId: string,
  updates: Partial<Expense>
): Promise<ApiResponse<Expense>> {
  const { data, error } = await supabase
    .from('expenses')
    .update(updates)
    .eq('id', expenseId)
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }
  return { data: data as Expense }
}

export async function deleteExpense(expenseId: string): Promise<ApiResponse<void>> {
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', expenseId)

  if (error) {
    return { error: error.message }
  }
  return {}
}

