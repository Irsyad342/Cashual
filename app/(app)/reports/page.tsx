'use client'

import { useMemo, useState } from 'react'
import { Printer } from 'lucide-react'
import { CategoryDonut, DailyLine, MonthlyTrend, WalletBars } from '@/components/app/charts'
import { FinCalendar } from '@/components/app/fin-calendar'
import { PageHeader } from '@/components/app/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs } from '@/components/ui/tabs'
import { useTransactionsRange, useWallets } from '@/hooks/use-cashual'
import {
  addMonths,
  cn,
  currentMonthKey,
  formatCompact,
  formatIDR,
  monthLabel,
  monthRange,
} from '@/lib/utils'

type Tab = 'summary' | 'category' | 'trend' | 'wallet' | 'calendar'

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('mt-1 font-display text-lg font-extrabold tabular-nums', color)}>{value}</p>
    </div>
  )
}

export default function ReportsPage() {
  const month = currentMonthKey()
  const [tab, setTab] = useState<Tab>('summary')
  const [kind, setKind] = useState<'expense' | 'income'>('expense')

  const from = monthRange(addMonths(month, -5)).from
  const to = monthRange(month).to
  const { transactions, loading } = useTransactionsRange(from, to)
  const { wallets, balances } = useWallets()

  const monthTxs = useMemo(() => {
    const { from: mf, to: mt } = monthRange(month)
    return transactions.filter((t) => t.date >= mf && t.date <= mt)
  }, [transactions, month])

  const income = monthTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const net = income - expense
  const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0

  const trend = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => addMonths(month, -5 + i))
    return months.map((mk) => {
      const label = new Date(`${mk}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'short' })
      let inc = 0
      let exp = 0
      for (const t of transactions) {
        if (!t.date.startsWith(mk)) continue
        if (t.type === 'income') inc += t.amount
        else if (t.type === 'expense') exp += t.amount
      }
      return { name: label, income: inc, expense: exp }
    })
  }, [transactions, month])

  const catData = useMemo(() => {
    const map = new Map<string, { value: number; color: string; name: string }>()
    for (const t of monthTxs) {
      if (t.type !== kind) continue
      const key = t.category?.id ?? 'none'
      const cur =
        map.get(key) ??
        { value: 0, color: t.category?.color ?? '#A8B0A3', name: t.category?.name ?? 'Tanpa kategori' }
      cur.value += t.amount
      map.set(key, cur)
    }
    return [...map.values()].sort((a, b) => b.value - a.value)
  }, [monthTxs, kind])
  const catTotal = catData.reduce((s, d) => s + d.value, 0)

  const daily = useMemo(() => {
    const days = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()
    return Array.from({ length: days }, (_, i) => {
      const iso = `${month}-${String(i + 1).padStart(2, '0')}`
      const amount = monthTxs
        .filter((t) => t.date === iso && t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0)
      return { name: String(i + 1), amount }
    })
  }, [monthTxs, month])

  const walletData = wallets
    .filter((w) => !w.is_archived)
    .map((w) => ({ name: w.name, value: balances[w.id] ?? 0, color: w.color }))

  const monthPerWallet = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>()
    for (const t of monthTxs) {
      if (t.type === 'transfer' || !t.wallet_id) continue
      const cur = map.get(t.wallet_id) ?? { income: 0, expense: 0 }
      if (t.type === 'income') cur.income += t.amount
      else cur.expense += t.amount
      map.set(t.wallet_id, cur)
    }
    return map
  }, [monthTxs])

  return (
    <div>
      <PageHeader
        title="Laporan"
        back={false}
        right={
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Cetak / simpan PDF"
            className="no-print rounded-xl border border-border bg-card p-2.5"
          >
            <Printer className="h-4 w-4" />
          </button>
        }
      />

      <p className="mb-3 text-sm text-muted-foreground">
        {monthLabel(month)} \u00b7 ringkasan 6 bulan terakhir
      </p>

      <Tabs
        tabs={[
          { value: 'summary', label: 'Ringkasan' },
          { value: 'category', label: 'Kategori' },
          { value: 'trend', label: 'Tren' },
          { value: 'wallet', label: 'Dompet' },
          { value: 'calendar', label: 'Kalender' },
        ]}
        value={tab}
        onChange={(v) => setTab(v)}
        className="no-print mb-4"
      />

      {loading ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <div className="space-y-4 pb-4">
          {tab === 'summary' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <StatCard label="Pemasukan" value={formatIDR(income)} color="text-success" />
                <StatCard label="Pengeluaran" value={formatIDR(expense)} color="text-destructive" />
                <StatCard
                  label="Selisih"
                  value={formatIDR(net)}
                  color={net >= 0 ? 'text-success' : 'text-destructive'}
                />
                <StatCard label="Rasio menabung" value={`${savingsRate}%`} color="text-foreground" />
              </div>
              <section className="rounded-2xl border border-border bg-card p-4 no-print">
                <h2 className="mb-2 font-display text-sm font-bold">Pengeluaran harian</h2>
                <DailyLine data={daily} />
              </section>
              <section className="rounded-2xl border border-border bg-card p-4">
                <h2 className="mb-2 font-display text-sm font-bold">Tren 6 bulan</h2>
                <MonthlyTrend data={trend} />
              </section>
            </>
          )}

          {tab === 'category' && (
            <section className="rounded-2xl border border-border bg-card p-4">
              <div className="no-print mb-3 flex gap-1 rounded-xl bg-muted p-1">
                {(['expense', 'income'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={cn(
                      'flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                      kind === k ? 'bg-card shadow-sm' : 'text-muted-foreground'
                    )}
                  >
                    {k === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
                  </button>
                ))}
              </div>
              {catData.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Belum ada data.</p>
              ) : (
                <>
                  <CategoryDonut data={catData} total={catTotal} />
                  <ul className="mt-3 space-y-2">
                    {catData.map((d) => (
                      <li key={d.name} className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: d.color }}
                          />
                          <span className="truncate font-medium">{d.name}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="font-bold tabular-nums">{formatIDR(d.value)}</span>
                          <span className="ml-1.5 text-xs text-muted-foreground">
                            {catTotal ? Math.round((d.value / catTotal) * 100) : 0}%
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}

          {tab === 'trend' && (
            <section className="rounded-2xl border border-border bg-card p-4">
              <h2 className="mb-2 font-display text-sm font-bold">Masuk vs Keluar \u2014 6 bulan terakhir</h2>
              <MonthlyTrend data={trend} />
            </section>
          )}

          {tab === 'wallet' && (
            <>
              <section className="rounded-2xl border border-border bg-card p-4">
                <h2 className="mb-2 font-display text-sm font-bold">Saldo per dompet</h2>
                {walletData.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">Belum ada dompet.</p>
                ) : (
                  <WalletBars data={walletData} />
                )}
              </section>
              <section className="rounded-2xl border border-border bg-card p-4">
                <h2 className="mb-2 font-display text-sm font-bold">Arus bulan ini</h2>
                <ul className="space-y-2.5">
                  {wallets
                    .filter((w) => !w.is_archived)
                    .map((w) => {
                      const f = monthPerWallet.get(w.id) ?? { income: 0, expense: 0 }
                      return (
                        <li key={w.id} className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate font-medium">{w.name}</span>
                          <span className="shrink-0 tabular-nums">
                            <span className="text-success">+{formatCompact(f.income)}</span>{' '}
                            <span className="text-destructive">\u2212{formatCompact(f.expense)}</span>
                          </span>
                        </li>
                      )
                    })}
                </ul>
              </section>
            </>
          )}

          {tab === 'calendar' && <FinCalendar month={month} transactions={monthTxs} />}
        </div>
      )}
    </div>
  )
}
