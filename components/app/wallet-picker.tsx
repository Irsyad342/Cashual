'use client'

import Link from 'next/link'
import { CatIcon } from '@/components/app/icon'
import { walletTypeIcon } from '@/lib/constants'
import { cn, formatIDR } from '@/lib/utils'
import type { Wallet } from '@/lib/types'

export function WalletPicker({
  wallets,
  balances,
  value,
  onChange,
  label,
  excludeId,
}: {
  wallets: Wallet[]
  balances: Record<string, number>
  value: string
  onChange: (id: string) => void
  label: string
  excludeId?: string | null
}) {
  const list = wallets.filter((w) => !w.is_archived && w.id !== excludeId)

  if (list.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
        Belum ada dompet yang cocok.{' '}
        <Link href="/wallets" className="font-semibold text-foreground hover:underline">
          Buat dompet dulu
        </Link>
      </div>
    )
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-muted-foreground">{label}</p>
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {list.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => onChange(w.id)}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2.5 transition-all',
              value === w.id ? 'border-primary bg-primary/10' : 'border-border'
            )}
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{ backgroundColor: `${w.color}22`, color: w.color }}
            >
              <CatIcon name={walletTypeIcon(w.type)} className="h-4 w-4" />
            </span>
            <span className="text-left">
              <span className="block max-w-28 truncate text-xs font-semibold">{w.name}</span>
              <span className="block text-[11px] tabular-nums text-muted-foreground">
                {formatIDR(balances[w.id] ?? 0)}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
