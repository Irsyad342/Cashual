export type TxType = 'expense' | 'income' | 'transfer'
export type WalletType = 'cash' | 'bank' | 'e_wallet' | 'credit_card' | 'savings' | 'investment' | 'other'
export type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly'

export interface Profile {
  id: string
  full_name: string
  avatar_url: string | null
  currency: string
  timezone: string
  theme: 'dark' | 'light'
  hide_balances: boolean
  created_at: string
  updated_at: string
}

export interface Wallet {
  id: string
  user_id: string
  name: string
  type: WalletType
  provider: string | null
  color: string
  icon: string
  initial_balance: number
  billing_day: number | null
  position: number
  is_archived: boolean
  created_at: string
  updated_at: string
}

export interface WalletBalance {
  wallet_id: string
  user_id: string
  name: string
  balance: number
  transaction_count: number
}

export interface Category {
  id: string
  user_id: string
  name: string
  kind: 'expense' | 'income'
  icon: string
  color: string
  is_default: boolean
  position: number
  created_at: string
}

export interface Merchant {
  id: string
  user_id: string
  name: string
  logo_key: string | null
  color: string | null
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  type: TxType
  amount: number
  wallet_id: string | null
  destination_wallet_id: string | null
  category_id: string | null
  merchant_id: string | null
  recurring_id: string | null
  date: string
  note: string | null
  receipt_path: string | null
  created_at: string
  updated_at: string
}

export interface TxJoined extends Transaction {
  category?: Pick<Category, 'id' | 'name' | 'kind' | 'icon' | 'color'> | null
  merchant?: { id: string; name: string; color: string | null } | null
  wallet?: Pick<Wallet, 'id' | 'name' | 'type' | 'color' | 'icon'> | null
  destination?: Pick<Wallet, 'id' | 'name' | 'type' | 'color' | 'icon'> | null
}

export interface Budget {
  id: string
  user_id: string
  name: string
  category_id: string | null
  amount: number
  period: 'monthly'
  start_date: string
  created_at: string
  updated_at: string
}

export interface SavingsGoal {
  id: string
  user_id: string
  name: string
  target_amount: number
  target_date: string | null
  color: string
  icon: string
  status: 'active' | 'completed' | 'archived'
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface GoalContribution {
  id: string
  user_id: string
  goal_id: string
  amount: number
  date: string
  note: string | null
  created_at: string
}

export interface RecurringTransaction {
  id: string
  user_id: string
  name: string
  type: 'expense' | 'income'
  amount: number
  wallet_id: string | null
  category_id: string | null
  merchant_id: string | null
  note: string | null
  frequency: Frequency
  interval_count: number
  weekday: number | null
  day_of_month: number | null
  next_due_date: string
  end_date: string | null
  is_active: boolean
  auto_post: boolean
  last_posted_at: string | null
  created_at: string
  updated_at: string
}

export interface BillReminder {
  id: string
  user_id: string
  name: string
  amount: number | null
  category_id: string | null
  wallet_id: string | null
  due_date: string
  repeat: 'once' | 'weekly' | 'monthly' | 'yearly'
  notify_days_before: number
  is_paid: boolean
  last_paid_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Tag {
  id: string
  user_id: string
  name: string
  color: string | null
}

export interface TransactionTag {
  transaction_id: string
  tag_id: string
}
