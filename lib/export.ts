import { createClient } from '@/lib/supabase/client'
import type { TxJoined } from './types'
import { todayISO } from './utils'

export function downloadFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function csvEscape(v: unknown) {
  const s = String(v ?? '')
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return ''
  const headers = Object.keys(rows[0])
  return [headers.join(','), ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(','))].join('\n')
}

const TYPE_LABEL: Record<string, string> = {
  expense: 'Pengeluaran',
  income: 'Pemasukan',
  transfer: 'Transfer',
}

export function exportTransactionsCSV(txs: TxJoined[]) {
  const rows = txs.map((t) => ({
    Tanggal: t.date,
    Jenis: TYPE_LABEL[t.type] ?? t.type,
    Kategori: t.category?.name ?? '',
    Dompet: t.wallet?.name ?? '',
    'Dompet Tujuan': t.destination?.name ?? '',
    Jumlah: t.amount,
    Keterangan: t.note ?? '',
    Merchant: t.merchant?.name ?? '',
  }))
  // BOM supaya Excel membaca UTF-8 dengan benar
  downloadFile(`cashual-transaksi-${todayISO()}.csv`, '\ufeff' + toCSV(rows), 'text/csv;charset=utf-8')
}

export interface Backup {
  version: number
  exported_at: string
  data: Record<string, unknown[]>
}

const BACKUP_TABLES = [
  'profiles',
  'wallets',
  'categories',
  'merchants',
  'transactions',
  'budgets',
  'savings_goals',
  'savings_goal_contributions',
  'recurring_transactions',
  'bill_reminders',
  'tags',
  'transaction_tags',
] as const

export async function buildBackup(): Promise<Backup> {
  const sb = createClient()
  const data: Record<string, unknown[]> = {}
  for (const t of BACKUP_TABLES) {
    const { data: rows, error } = await sb.from(t).select('*')
    if (error) throw new Error(`${t}: ${error.message}`)
    data[t] = rows ?? []
  }
  return { version: 1, exported_at: new Date().toISOString(), data }
}

export async function exportBackup() {
  const b = await buildBackup()
  downloadFile(`cashual-backup-${todayISO()}.json`, JSON.stringify(b, null, 2), 'application/json')
}

const RESTORE_DELETE_ORDER = [
  'transaction_tags',
  'tags',
  'bill_reminders',
  'recurring_transactions',
  'savings_goal_contributions',
  'savings_goals',
  'budgets',
  'transactions',
  'merchants',
  'categories',
  'wallets',
  'profiles',
]

const RESTORE_INSERT_ORDER = [...BACKUP_TABLES]

export async function restoreBackup(jsonText: string) {
  const parsed = JSON.parse(jsonText) as Backup
  if (!parsed?.data?.transactions) throw new Error('File backup tidak valid.')
  const sb = createClient()
  for (const t of RESTORE_DELETE_ORDER) {
    const { error } = await sb
      .from(t)
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000')
    if (error) throw new Error(`Gagal menghapus ${t}: ${error.message}`)
  }
  for (const t of RESTORE_INSERT_ORDER) {
    const rows = parsed.data[t]
    if (!Array.isArray(rows) || rows.length === 0) continue
    const { error } = await sb.from(t).insert(rows)
    if (error) throw new Error(`Gagal memulihkan ${t}: ${error.message}`)
  }
}
