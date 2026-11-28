import { createClient } from '@/lib/supabase/client'
import type {
  BillReminder,
  Budget,
  Category,
  GoalContribution,
  Profile,
  RecurringTransaction,
  SavingsGoal,
  Transaction,
  TxJoined,
  Wallet,
  WalletBalance,
  WalletType,
} from '@/lib/types'

export const TX_SELECT = `*, category:categories!transactions_category_id_fkey(id,name,kind,icon,color), merchant:merchants!transactions_merchant_id_fkey(id,name,color), wallet:wallets!transactions_wallet_id_fkey(id,name,type,color,icon), destination:wallets!transactions_destination_wallet_id_fkey(id,name,type,color,icon)`

export function mapPgError(msg: string): string {
  if (/WALLETS_DIFFERENT/.test(msg)) return 'Dompet sumber dan tujuan harus berbeda.'
  if (/WALLET_NOT_FOUND/.test(msg)) return 'Dompet tidak ditemukan.'
  if (/AMOUNT_POSITIVE/.test(msg)) return 'Jumlah harus lebih besar dari nol.'
  if (/txn_shape/.test(msg)) return 'Data transaksi tidak lengkap.'
  if (/duplicate key/i.test(msg)) return 'Data dengan nama yang sama sudah ada.'
  return msg
}

async function requireUser() {
  const sb = createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) throw new Error('Sesi berakhir. Silakan login kembali.')
  return { sb, uid: user.id }
}

/* ------------------------------ profile ------------------------------ */

export async function fetchProfile(): Promise<Profile | null> {
  const { sb } = await requireUser()
  const { data } = await sb.from('profiles').select('*').maybeSingle()
  return (data ?? null) as Profile | null
}

export async function updateProfile(
  patch: Partial<Pick<Profile, 'full_name' | 'avatar_url' | 'theme' | 'hide_balances' | 'currency' | 'timezone'>>
) {
  const { sb, uid } = await requireUser()
  const { error } = await sb.from('profiles').update(patch).eq('id', uid)
  if (error) throw error
}

/* ------------------------------ wallets ------------------------------ */

export async function fetchWallets(): Promise<Wallet[]> {
  const { sb } = await requireUser()
  const { data, error } = await sb.from('wallets').select('*').order('position').order('created_at')
  if (error) throw error
  return (data ?? []) as Wallet[]
}

export async function fetchBalances(): Promise<Record<string, number>> {
  const { sb } = await requireUser()
  const { data, error } = await sb.from('wallet_balances').select('*')
  if (error) throw error
  const map: Record<string, number> = {}
  for (const r of (data ?? []) as WalletBalance[]) map[r.wallet_id] = Number(r.balance)
  return map
}

export interface WalletInput {
  name: string
  type: WalletType
  color: string
  icon: string
  initial_balance: number
  provider?: string | null
  billing_day?: number | null
}

export async function createWallet(input: WalletInput): Promise<Wallet> {
  const { sb, uid } = await requireUser()
  const { data, error } = await sb
    .from('wallets')
    .insert({ ...input, user_id: uid })
    .select()
    .single()
  if (error) throw new Error(mapPgError(error.message))
  return data as Wallet
}

export async function updateWallet(
  id: string,
  patch: Partial<WalletInput & { is_archived: boolean; position: number }>
) {
  const { sb } = await requireUser()
  const { error } = await sb.from('wallets').update(patch).eq('id', id)
  if (error) throw new Error(mapPgError(error.message))
}

export async function deleteWallet(id: string) {
  const { sb } = await requireUser()
  const { count, error: cntErr } = await sb
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .or(`wallet_id.eq.${id},destination_wallet_id.eq.${id}`)
  if (cntErr) throw cntErr
  if ((count ?? 0) > 0) {
    throw new Error('Dompet masih dipakai transaksi. Hapus atau pindahkan transaksinya dulu.')
  }
  const { error } = await sb.from('wallets').delete().eq('id', id)
  if (error) throw error
}

/* ---------------------------- categories ----------------------------- */

export async function fetchCategories(): Promise<Category[]> {
  const { sb } = await requireUser()
  const { data, error } = await sb.from('categories').select('*').order('kind').order('position')
  if (error) throw error
  return (data ?? []) as Category[]
}

export async function createCategory(input: {
  name: string
  kind: 'expense' | 'income'
  icon: string
  color: string
}): Promise<Category> {
  const { sb, uid } = await requireUser()
  const { data, error } = await sb
    .from('categories')
    .insert({ ...input, user_id: uid })
    .select()
    .single()
  if (error) throw new Error(mapPgError(error.message))
  return data as Category
}

async function resolveMerchant(sb: ReturnType<typeof createClient>, uid: string, name: string): Promise<string | null> {
  const { data } = await sb.from('merchants').select('id').eq('user_id', uid).ilike('name', name).limit(1)
  if (data && data.length) return (data[0] as { id: string }).id
  const { data: created, error } = await sb.from('merchants').insert({ user_id: uid, name }).select('id').single()
  if (error || !created) return null
  return (created as { id: string }).id
}

/* ---------------------------- transactions --------------------------- */

export interface TxInput {
  type: 'expense' | 'income'
  wallet_id: string
  category_id?: string | null
  amount: number
  date: string
  note?: string | null
  merchant?: string | null
}

export interface TransferInput {
  from: string
  to: string
  amount: number
  date: string
  note?: string | null
  fee?: number
  fee_category?: string | null
}

export async function createTransaction(input: TxInput): Promise<Transaction> {
  const { sb, uid } = await requireUser()
  let merchant_id: string | null = null
  if (input.merchant && input.merchant.trim()) {
    merchant_id = await resolveMerchant(sb, uid, input.merchant.trim())
  }
  const { data, error } = await sb
    .from('transactions')
    .insert({
      user_id: uid,
      type: input.type,
      wallet_id: input.wallet_id,
      category_id: input.category_id ?? null,
      amount: input.amount,
      date: input.date,
      note: input.note?.trim() || null,
      merchant_id,
    })
    .select()
    .single()
  if (error) throw new Error(mapPgError(error.message))
  return data as Transaction
}

export async function createTransfer(input: TransferInput): Promise<string> {
  const { sb } = await requireUser()
  const { data, error } = await sb.rpc('transfer_funds', {
    p_from: input.from,
    p_to: input.to,
    p_amount: input.amount,
    p_fee: input.fee ?? 0,
    p_date: input.date,
    p_note: input.note?.trim() || null,
    p_fee_category: input.fee_category ?? null,
  })
  if (error) throw new Error(mapPgError(error.message))
  return data as string
}

export async function updateTransaction(
  id: string,
  patch: {
    amount?: number
    date?: string
    note?: string | null
    category_id?: string | null
    wallet_id?: string
    destination_wallet_id?: string | null
  }
) {
  const { sb } = await requireUser()
  const { error } = await sb.from('transactions').update(patch).eq('id', id)
  if (error) throw new Error(mapPgError(error.message))
}

export async function deleteTransaction(id: string) {
  const { sb } = await requireUser()
  const { error } = await sb.from('transactions').delete().eq('id', id)
  if (error) throw error
}

export async function fetchTransaction(id: string): Promise<TxJoined | null> {
  const { sb } = await requireUser()
  const { data } = await sb.from('transactions').select(TX_SELECT).eq('id', id).maybeSingle()
  return (data ?? null) as TxJoined | null
}

export async function fetchTransactionsRange(from: string, to: string): Promise<TxJoined[]> {
  const { sb } = await requireUser()
  const { data, error } = await sb
    .from('transactions')
    .select(TX_SELECT)
    .gte('date', from)
    .lte('date', to)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as TxJoined[]
}

export async function fetchTransactionsAll(): Promise<TxJoined[]> {
  const { sb } = await requireUser()
  const { data, error } = await sb
    .from('transactions')
    .select(TX_SELECT)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as TxJoined[]
}

/* ------------------------------ receipts ----------------------------- */

export async function uploadReceipt(txId: string, file: File) {
  const { sb, uid } = await requireUser()
  const safeName = file.name.replace(/[^\w.\-]+/g, '_').slice(-80)
  const path = `${uid}/${txId}/${Date.now()}-${safeName}`
  const { error } = await sb.storage.from('receipts').upload(path, file, { upsert: false })
  if (error) throw new Error(`Gagal mengunggah struk: ${error.message}`)
  const { error: upErr } = await sb.from('transactions').update({ receipt_path: path }).eq('id', txId)
  if (upErr) throw upErr
}

export async function deleteReceipt(txId: string, path: string) {
  const { sb } = await requireUser()
  await sb.storage.from('receipts').remove([path])
  const { error } = await sb.from('transactions').update({ receipt_path: null }).eq('id', txId)
  if (error) throw error
}

export async function getReceiptUrl(path: string): Promise<string> {
  const { sb } = await requireUser()
  const { data } = await sb.storage.from('receipts').createSignedUrl(path, 3600)
  if (!data) throw new Error('Gagal memuat struk.')
  return data.signedUrl
}

/* ------------------------------ budgets ------------------------------ */

export async function fetchBudgets(): Promise<Budget[]> {
  const { sb } = await requireUser()
  const { data, error } = await sb.from('budgets').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Budget[]
}

export interface BudgetInput {
  name: string
  category_id: string | null
  amount: number
  start_date: string
}

export async function createBudget(input: BudgetInput): Promise<Budget> {
  const { sb, uid } = await requireUser()
  const { data, error } = await sb.from('budgets').insert({ ...input, user_id: uid }).select().single()
  if (error) throw new Error(mapPgError(error.message))
  return data as Budget
}

export async function updateBudget(id: string, patch: Partial<BudgetInput>) {
  const { sb } = await requireUser()
  const { error } = await sb.from('budgets').update(patch).eq('id', id)
  if (error) throw new Error(mapPgError(error.message))
}

export async function deleteBudget(id: string) {
  const { sb } = await requireUser()
  const { error } = await sb.from('budgets').delete().eq('id', id)
  if (error) throw error
}

/* ------------------------------- goals ------------------------------- */

export async function fetchGoals(): Promise<SavingsGoal[]> {
  const { sb } = await requireUser()
  const { data, error } = await sb.from('savings_goals').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as SavingsGoal[]
}

export async function fetchContributions(): Promise<GoalContribution[]> {
  const { sb } = await requireUser()
  const { data, error } = await sb
    .from('savings_goal_contributions')
    .select('*')
    .order('date', { ascending: false })
  if (error) throw error
  return (data ?? []) as GoalContribution[]
}

export interface GoalInput {
  name: string
  target_amount: number
  target_date: string | null
  color: string
  icon: string
}

export async function createGoal(input: GoalInput): Promise<SavingsGoal> {
  const { sb, uid } = await requireUser()
  const { data, error } = await sb.from('savings_goals').insert({ ...input, user_id: uid }).select().single()
  if (error) throw new Error(mapPgError(error.message))
  return data as SavingsGoal
}

export async function updateGoal(id: string, patch: Partial<GoalInput & { status: SavingsGoal['status'] }>) {
  const { sb } = await requireUser()
  const { error } = await sb.from('savings_goals').update(patch).eq('id', id)
  if (error) throw new Error(mapPgError(error.message))
}

export async function deleteGoal(id: string) {
  const { sb } = await requireUser()
  const { error } = await sb.from('savings_goals').delete().eq('id', id)
  if (error) throw error
}

export async function addContribution(goal: SavingsGoal, amount: number, date: string, note?: string | null) {
  const { sb, uid } = await requireUser()
  const { error } = await sb
    .from('savings_goal_contributions')
    .insert({ user_id: uid, goal_id: goal.id, amount, date, note: note?.trim() || null })
  if (error) throw new Error(mapPgError(error.message))

  const { data: agg } = await sb.from('savings_goal_contributions').select('amount').eq('goal_id', goal.id)
  const total = (agg ?? []).reduce((s, r) => s + Number((r as { amount: number }).amount), 0)
  const patch: Partial<SavingsGoal> = {}
  if (total >= goal.target_amount && goal.status === 'active') {
    patch.status = 'completed'
    patch.completed_at = new Date().toISOString()
  } else if (total < goal.target_amount && goal.status === 'completed') {
    patch.status = 'active'
    patch.completed_at = null
  }
  if (Object.keys(patch).length) {
    await sb.from('savings_goals').update(patch).eq('id', goal.id)
  }
}

/* ----------------------------- recurring ------------------------------ */

export async function fetchRecurring(): Promise<RecurringTransaction[]> {
  const { sb } = await requireUser()
  const { data, error } = await sb
    .from('recurring_transactions')
    .select('*')
    .order('next_due_date')
  if (error) throw error
  return (data ?? []) as RecurringTransaction[]
}

export interface RecurringInput {
  name: string
  type: 'expense' | 'income'
  amount: number
  wallet_id: string
  category_id: string | null
  note: string | null
  frequency: RecurringTransaction['frequency']
  interval_count: number
  next_due_date: string
  end_date: string | null
  auto_post: boolean
}

export async function createRecurring(input: RecurringInput): Promise<RecurringTransaction> {
  const { sb, uid } = await requireUser()
  const { data, error } = await sb.from('recurring_transactions').insert({ ...input, user_id: uid }).select().single()
  if (error) throw new Error(mapPgError(error.message))
  return data as RecurringTransaction
}

export async function updateRecurring(id: string, patch: Partial<RecurringInput & { is_active: boolean }>) {
  const { sb } = await requireUser()
  const { error } = await sb.from('recurring_transactions').update(patch).eq('id', id)
  if (error) throw new Error(mapPgError(error.message))
}

export async function deleteRecurring(id: string) {
  const { sb } = await requireUser()
  const { error } = await sb.from('recurring_transactions').delete().eq('id', id)
  if (error) throw error
}

/* ------------------------------- bills ------------------------------- */

export async function fetchBills(): Promise<BillReminder[]> {
  const { sb } = await requireUser()
  const { data, error } = await sb.from('bill_reminders').select('*').order('due_date')
  if (error) throw error
  return (data ?? []) as BillReminder[]
}

export interface BillInput {
  name: string
  amount: number
  category_id: string | null
  wallet_id: string | null
  due_date: string
  repeat: BillReminder['repeat']
  notify_days_before: number
  notes: string | null
}

export async function createBill(input: BillInput): Promise<BillReminder> {
  const { sb, uid } = await requireUser()
  const { data, error } = await sb.from('bill_reminders').insert({ ...input, user_id: uid }).select().single()
  if (error) throw new Error(mapPgError(error.message))
  return data as BillReminder
}

export async function updateBill(id: string, patch: Partial<BillInput & { is_paid: boolean }>) {
  const { sb } = await requireUser()
  const { error } = await sb.from('bill_reminders').update(patch).eq('id', id)
  if (error) throw new Error(mapPgError(error.message))
}

export async function deleteBill(id: string) {
  const { sb } = await requireUser()
  const { error } = await sb.from('bill_reminders').delete().eq('id', id)
  if (error) throw error
}

function nextDueDate(iso: string, repeat: BillReminder['repeat']): string {
  if (repeat === 'once') return iso
  const d = new Date(`${iso}T00:00:00`)
  if (repeat === 'weekly') d.setDate(d.getDate() + 7)
  else if (repeat === 'monthly') d.setMonth(d.getMonth() + 1)
  else d.setFullYear(d.getFullYear() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export async function payBill(bill: BillReminder, walletId: string, date: string): Promise<Transaction> {
  const { sb, uid } = await requireUser()
  const { data: tx, error } = await sb
    .from('transactions')
    .insert({
      user_id: uid,
      type: 'expense',
      amount: bill.amount ?? 0,
      wallet_id: walletId,
      category_id: bill.category_id,
      date,
      note: bill.name,
    })
    .select()
    .single()
  if (error) throw new Error(mapPgError(error.message))
  const due = bill.repeat === 'once' ? bill.due_date : nextDueDate(bill.due_date, bill.repeat)
  await sb
    .from('bill_reminders')
    .update({ is_paid: bill.repeat === 'once' ? true : false, last_paid_date: date, due_date: due })
    .eq('id', bill.id)
  return tx as Transaction
}
