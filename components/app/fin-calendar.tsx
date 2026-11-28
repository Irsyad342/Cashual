'use client'

import { useMemo, useState } from 'react'
import { TxItem } from '@/components/app/tx-item'
import { cn, daysInMonth } from '@/lib/utils'
import type { TxJoined } from '@/lib/types'

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

function formatCompactShort(n: number) {
  const v = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Math.abs(n))
  return `${n > 0 ? '+' : '\u2212'}${v}`
}

export function FinCalendar({ month, transactions }: { month: string; transactions: TxJoined[] }) {
  const [selected, setSelected] = useState<string | null>(null)

  const byDay = useMemo(() => {
    const map = new Map<string, { net: number; count: number }>()
    for (const t of transactions) {
      const cur = map.get(t.date) ?? { net: 0, count: 0 }
      if (t.type === 'income') cur.net += t.amount
      else if (t.type === 'expense') cur.net -= t.amount
      cur.count += 1
      map.set(t.date, cur)
    }
    return map
  }, [transactions])

  const [y, m] = month.split('-').map(Number)
  const firstDow = new Date(y, m - 1, 1).getDay() // 0 = Minggu
  const totalDays = daysInMonth(month)

  const cells: (string | null)[] = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: totalDays }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ]

  const dayTxs = selected ? transactions.filter((t) => t.date === selected) : []

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-3">
        <div className="mb-1 grid grid-cols-7">
          {DAY_HEADERS.map((d) => (
            <div key={d} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((iso, i) => {
            if (!iso) return <div key={`pad-${i}`} />
            const info = byDay.get(iso)
            const day = Number(iso.slice(8, 10))
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelected(iso === selected ? null : iso)}
                className={cn(
                  'flex min-h-12 flex-col items-center rounded-lg border p-1 text-[10px] transition-colors',
                  iso === selected
                    ? 'border-primary bg-primary/10'
                    : info
                      ? 'border-border hover:bg-muted/60'
                      : 'border-transparent hover:bg-muted/60'
                )}
              >
                <span className="font-semibold">{day}</span>
                {info && (
                  <span
                    className={cn(
                      'mt-0.5 font-bold tabular-nums',
                      info.net > 0 ? 'text-success' : info.net < 0 ? 'text-destructive' : 'text-muted-foreground'
                    )}
                  >
                    {info.net === 0 ? '' : formatCompactShort(info.net)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {selected && (
        <div>
          <p className="mb-1 px-1 text-xs font-semibold text-muted-foreground">
            {dayTxs.length} transaksi pada tanggal terpilih
          </p>
          <div className="divide-y divide-border rounded-2xl border border-border bg-card">
            {dayTxs.length === 0 ? (
              <p className="p-4 text-center text-sm text-muted-foreground">Tidak ada transaksi.</p>
            ) : (
              dayTxs.map((t) => <TxItem key={t.id} tx={t} />)
            )}
          </div>
        </div>
      )}
    </div>
  )
}
