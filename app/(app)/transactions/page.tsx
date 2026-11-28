'use client'

import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { TxDetailSheet } from '@/components/app/tx-detail-sheet'
import { TxItem } from '@/components/app/tx-item'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useCategories, useTransactions, useWallets } from '@/hooks/use-cashual'
import { addMonths, cn, currentMonthKey, formatDateID, formatIDR, monthLabel } from '@/lib/utils'
import type { TxJoined } from '@/lib/types'

type TypeFilter = 'all' | 'expense' | 'income' | 'transfer'

function FilterChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors',
        active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'
      )}
    >
      {label}
    </button>
  )
}

export default function TransactionsPage() {
  const [month, setMonth] = useState(currentMonthKey())
  const { transactions, loading, refetch } = useTransactions(month)
  const { wallets } = useWallets()
  const { categories } = useCategories()

  const [type, setType] = useState<TypeFilter>('all')
  const [walletId, setWalletId] = useState('all')
  const [categoryId, setCategoryId] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<TxJoined | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return transactions.filter((t) => {
      if (type !== 'all' && t.type !== type) return false
      if (walletId !== 'all' && t.wallet_id !== walletId && t.destination_wallet_id !== walletId)
        return false
      if (categoryId !== 'all' && t.category_id !== categoryId) return false
      if (q) {
        const hay = [
          t.note,
          t.category?.name,
          t.merchant?.name,
          t.wallet?.name,
          t.destination?.name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [transactions, type, walletId, categoryId, query])

  const grouped = useMemo(() => {
    const map = new Map<string, TxJoined[]>()
    for (const t of filtered) {
      const arr = map.get(t.date) ?? []
      arr.push(t)
      map.set(t.date, arr)
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]))
  }, [filtered])

  const income = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  return (
    <div>
      <PageHeader
        title="Transaksi"
        back={false}
        right={
          <div className="flex items-center gap-1 rounded-xl bg-muted px-1.5 py-1">
            <button
              aria-label="Bulan sebelumnya"
              onClick={() => setMonth((m) => addMonths(m, -1))}
              className="rounded-lg p-1 hover:bg-card"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-28 text-center text-xs font-semibold">{monthLabel(month)}</span>
            <button
              aria-label="Bulan berikutnya"
              onClick={() => setMonth((m) => addMonths(m, 1))}
              className="rounded-lg p-1 hover:bg-card"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        }
      />

      {/* Ringkasan bulan */}
      <div className="mb-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-border bg-card p-3.5">
          <p className="text-xs text-muted-foreground">Masuk</p>
          <p className="text-sm font-bold tabular-nums text-success">{formatIDR(income)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5">
          <p className="text-xs text-muted-foreground">Keluar</p>
          <p className="text-sm font-bold tabular-nums text-destructive">{formatIDR(expense)}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="mb-3 space-y-2">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari keterangan, kategori, merchant\u2026"
            className="pl-10"
          />
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <FilterChip active={type === 'all'} onClick={() => setType('all')} label="Semua" />
          <FilterChip active={type === 'expense'} onClick={() => setType('expense')} label="Pengeluaran" />
          <FilterChip active={type === 'income'} onClick={() => setType('income')} label="Pemasukan" />
          <FilterChip active={type === 'transfer'} onClick={() => setType('transfer')} label="Transfer" />
          <select
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            aria-label="Filter dompet"
            className="h-9 shrink-0 rounded-full border border-border bg-card px-3.5 text-xs font-medium"
          >
            <option value="all">Semua dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-label="Filter kategori"
            className="h-9 shrink-0 rounded-full border border-border bg-card px-3.5 text-xs font-medium"
          >
            <option value="all">Semua kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Daftar */}
      {loading ? (
        <div className="space-y-1">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : grouped.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Tidak ada transaksi pada bulan/filter ini.
        </div>
      ) : (
        <div className="space-y-4 pb-4">
          {grouped.map(([date, items]) => {
            const dayNet = items
              .filter((t) => t.type !== 'transfer')
              .reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0)
            return (
              <div key={date}>
                <div className="mb-1 flex items-center justify-between px-3">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {formatDateID(date, 'full')}
                  </span>
                  <span
                    className={cn(
                      'text-xs font-bold tabular-nums',
                      dayNet >= 0 ? 'text-success' : 'text-destructive'
                    )}
                  >
                    {dayNet >= 0 ? '+' : '\u2212'}
                    {formatIDR(Math.abs(dayNet))}
                  </span>
                </div>
                <div className="divide-y divide-border rounded-2xl border border-border bg-card">
                  {items.map((t) => (
                    <TxItem key={t.id} tx={t} onClick={() => setSelected(t)} />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <TxDetailSheet
        tx={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onChanged={async () => {
          setSelected(null)
          await refetch()
        }}
      />
    </div>
  )
}
