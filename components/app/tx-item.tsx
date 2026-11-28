'use client'

import { CatIcon } from '@/components/app/icon'
import type { TxJoined } from '@/lib/types'
import { formatIDR } from '@/lib/utils'

export function TxItem({ tx, onClick }: { tx: TxJoined; onClick?: () => void }) {
  const color = tx.type === 'expense' ? '#EF5350' : tx.type === 'income' ? '#25A56A' : '#A8B0A3'
  const sign = tx.type === 'expense' ? '\u2212' : tx.type === 'income' ? '+' : ''
  const iconName = tx.type === 'transfer' ? 'arrow-left-right' : (tx.category?.icon ?? 'tag')
  const iconColor = tx.type === 'transfer' ? '#A8B0A3' : (tx.category?.color ?? '#A8B0A3')
  const title = tx.note?.trim() || tx.category?.name || tx.merchant?.name || 'Transaksi'
  const subtitle =
    tx.type === 'transfer'
      ? [tx.wallet?.name, tx.destination?.name].filter(Boolean).join(' \u2192 ')
      : [tx.category?.name, tx.wallet?.name].filter(Boolean).join(' \u00b7 ')

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-muted/50"
    >
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: `${iconColor}22`, color: iconColor }}
      >
        <CatIcon name={iconName} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>
      </span>
      <span className="shrink-0 text-sm font-bold tabular-nums" style={{ color }}>
        {sign} {formatIDR(tx.amount)}
      </span>
    </button>
  )
}
