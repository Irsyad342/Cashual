import { createClient } from '@/lib/supabase/client'
import { todayISO, ymd } from './utils'
import type { Frequency, RecurringTransaction } from './types'

export function advanceDate(iso: string, frequency: Frequency, intervalCount: number): string {
  const step = Math.max(1, intervalCount || 1)
  const d = new Date(`${iso}T00:00:00`)
  if (frequency === 'daily') d.setDate(d.getDate() + step)
  else if (frequency === 'weekly') d.setDate(d.getDate() + 7 * step)
  else if (frequency === 'monthly') d.setMonth(d.getMonth() + step)
  else d.setFullYear(d.getFullYear() + step)
  return ymd(d)
}

let processed = false

/**
 * Posts all due recurring transactions (auto_post = true).
 * Called once per session from the dashboard; each post advances
 * next_due_date so it is idempotent.
 */
export async function processDueRecurring(): Promise<void> {
  if (processed || typeof window === 'undefined') return
  processed = true
  try {
    const sb = createClient()
    const today = todayISO()
    const { data } = await sb
      .from('recurring_transactions')
      .select('*')
      .eq('is_active', true)
      .eq('auto_post', true)
      .lte('next_due_date', today)
    for (const r of (data ?? []) as RecurringTransaction[]) {
      let run = 0
      let d = r.next_due_date
      while (d <= today && run < 24 && (!r.end_date || d <= r.end_date)) {
        await sb.from('transactions').insert({
          user_id: r.user_id,
          type: r.type,
          amount: r.amount,
          wallet_id: r.wallet_id,
          category_id: r.category_id,
          merchant_id: r.merchant_id,
          recurring_id: r.id,
          date: d,
          note: r.note,
        })
        d = advanceDate(d, r.frequency, r.interval_count)
        run++
      }
      if (run > 0) {
        await sb
          .from('recurring_transactions')
          .update({ next_due_date: d, last_posted_at: today })
          .eq('id', r.id)
      }
    }
  } catch {
    // background job — never block the UI
  }
}

export async function postRecurringNow(r: RecurringTransaction): Promise<void> {
  const sb = createClient()
  const today = todayISO()
  await sb.from('transactions').insert({
    user_id: r.user_id,
    type: r.type,
    amount: r.amount,
    wallet_id: r.wallet_id,
    category_id: r.category_id,
    merchant_id: r.merchant_id,
    recurring_id: r.id,
    date: today,
    note: r.note,
  })
  await sb
    .from('recurring_transactions')
    .update({ next_due_date: advanceDate(today, r.frequency, r.interval_count), last_posted_at: today })
    .eq('id', r.id)
}
