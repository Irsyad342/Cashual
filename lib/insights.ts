import type { Budget, Category, TxJoined } from './types'
import { formatIDR } from './utils'

export interface Insight {
  kind: 'info' | 'warn' | 'trend'
  text: string
}

export function buildInsights(
  txs: TxJoined[],
  categories: Category[],
  budgets: Budget[],
  totalDays: number,
  todayDay: number
): Insight[] {
  const out: Insight[] = []
  const expenses = txs.filter((t) => t.type === 'expense')
  if (!expenses.length) {
    out.push({ kind: 'info', text: 'Belum ada pengeluaran bulan ini. Catat transaksi pertamamu!' })
    return out
  }

  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? 'Lainnya'
  const byCat = new Map<string, number>()
  let total = 0
  for (const t of expenses) {
    total += t.amount
    if (t.category_id) byCat.set(t.category_id, (byCat.get(t.category_id) ?? 0) + t.amount)
  }

  const top = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0]
  if (top) {
    const pct = Math.round((top[1] / total) * 100)
    out.push({ kind: 'trend', text: `Pengeluaran terbesar: ${catName(top[0])} \u2014 ${formatIDR(top[1])} (${pct}% dari total).` })
  }

  const biggest = [...expenses].sort((a, b) => b.amount - a.amount)[0]
  out.push({ kind: 'info', text: `Transaksi terbesar: ${formatIDR(biggest.amount)} \u2014 ${biggest.note || catName(biggest.category_id)}.` })

  const perDay = total / Math.max(1, Math.min(todayDay, totalDays))
  out.push({ kind: 'info', text: `Rata-rata ${formatIDR(perDay)}/hari. Proyeksi akhir bulan: ${formatIDR(perDay * totalDays)}.` })

  for (const b of budgets) {
    if (!b.category_id) continue
    const spent = byCat.get(b.category_id) ?? 0
    const pct = Math.round((spent / b.amount) * 100)
    if (pct >= 100) out.push({ kind: 'warn', text: `Anggaran \u201c${b.name}\u201d terlampaui (${pct}%). Saatnya evaluasi!` })
    else if (pct >= 90) out.push({ kind: 'warn', text: `Anggaran \u201c${b.name}\u201d sudah ${pct}% terpakai \u2014 waspada.` })
  }

  const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  if (income > 0) {
    const rate = Math.round(((income - total) / income) * 100)
    if (rate >= 20) out.push({ kind: 'trend', text: `Keren! Rasio menabung bulan ini ${rate}%.` })
    else if (rate < 0) out.push({ kind: 'warn', text: `Pengeluaran melebihi pemasukan ${formatIDR(total - income)}.` })
  }

  return out.slice(0, 4)
}
