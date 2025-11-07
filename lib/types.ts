export interface UserProfile {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  preferences: Record<string, any>
  created_at: string
  updated_at: string
}

export interface Trip {
  id: string
  user_id: string
  title: string
  destination: string
  start_date: string | null
  end_date: string | null
  duration_days: number | null
  budget: number | null
  estimated_budget: number | null
  actual_spent: number
  budget_remaining: number | null
  travelers_count: number
  preferences: Record<string, any>
  status: 'planning' | 'active' | 'completed' | 'cancelled'
  created_at: string
  updated_at: string
}

export interface TripItem {
  id: string
  trip_id: string
  day_number: number
  date: string | null
  item_type: 'attraction' | 'restaurant' | 'hotel' | 'transport' | 'activity' | 'other'
  title: string
  description: string | null
  location_name: string | null
  latitude: number | null
  longitude: number | null
  address: string | null
  start_time: string | null
  end_time: string | null
  duration_minutes: number | null
  estimated_cost: number | null
  actual_cost: number | null
  order_index: number
  metadata: Record<string, any>
  created_at: string
  updated_at: string
}

export interface Expense {
  id: string
  trip_id: string
  trip_item_id: string | null
  category: 'transport' | 'accommodation' | 'food' | 'attraction' | 'shopping' | 'other'
  description: string
  amount: number
  currency: string
  expense_date: string
  payment_method: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface TripWithItems extends Trip {
  trip_items?: TripItem[]
  expenses?: Expense[]
}

