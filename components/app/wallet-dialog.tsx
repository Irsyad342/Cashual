'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { AmountInput } from '@/components/app/amount-input'
import { CatIcon } from '@/components/app/icon'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { COLOR_PALETTE, ICON_CHOICES, WALLET_TYPES } from '@/lib/constants'
import type { Wallet } from '@/lib/types'
import { cn } from '@/lib/utils'

export interface WalletFormValues {
  name: string
  type: Wallet['type']
  color: string
  icon: string
  initial_balance: number
  provider: string | null
  billing_day: number | null
}

export function WalletDialog({
  open,
  onClose,
  initial,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  initial?: Wallet | null
  onSubmit: (values: WalletFormValues) => Promise<void>
}) {
  const isEdit = Boolean(initial)
  const [name, setName] = useState('')
  const [type, setType] = useState<Wallet['type']>('cash')
  const [color, setColor] = useState(COLOR_PALETTE[0])
  const [icon, setIcon] = useState('wallet')
  const [initialBalance, setInitialBalance] = useState(0)
  const [provider, setProvider] = useState('')
  const [billingDay, setBillingDay] = useState('10')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(initial?.name ?? '')
    setType(initial?.type ?? 'cash')
    setColor(initial?.color ?? COLOR_PALETTE[0])
    setIcon(initial?.icon ?? 'wallet')
    setInitialBalance(initial?.initial_balance ?? 0)
    setProvider(initial?.provider ?? '')
    setBillingDay(initial?.billing_day ? String(initial.billing_day) : '10')
    setError(null)
  }, [open, initial])

  async function handleSave() {
    setError(null)
    if (!name.trim()) {
      setError('Nama dompet wajib diisi.')
      return
    }
    setSaving(true)
    try {
      await onSubmit({
        name: name.trim(),
        type,
        color,
        icon,
        initial_balance: initialBalance,
        provider: provider.trim() || null,
        billing_day:
          type === 'credit_card' ? Math.min(31, Math.max(1, Number(billingDay) || 1)) : null,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Terjadi kesalahan.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={isEdit ? 'Ubah dompet' : 'Dompet baru'}>
      <div className="space-y-4">
        {error && (
          <p className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">{error}</p>
        )}

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Nama</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: BCA, GoPay, Tunai"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Jenis</label>
          <div className="grid grid-cols-4 gap-2">
            {WALLET_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] font-medium',
                  type === t.value ? 'border-primary bg-primary/10' : 'border-border'
                )}
              >
                <CatIcon name={t.icon} className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Warna</label>
          <div className="flex flex-wrap gap-2">
            {COLOR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Warna ${c}`}
                onClick={() => setColor(c)}
                className={cn(
                  'h-8 w-8 rounded-full ring-offset-2 ring-offset-card transition-all',
                  color === c && 'ring-2 ring-foreground'
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Ikon</label>
          <div className="flex flex-wrap gap-2">
            {ICON_CHOICES.map((ic) => (
              <button
                key={ic}
                type="button"
                onClick={() => setIcon(ic)}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-xl border',
                  icon === ic ? 'border-primary bg-primary/10' : 'border-border'
                )}
              >
                <CatIcon name={ic} className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Saldo awal</label>
          <AmountInput value={initialBalance} onChange={setInitialBalance} />
          {isEdit && (
            <p className="text-xs text-muted-foreground">
              Saldo dompet dihitung otomatis: saldo awal + seluruh transaksi.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Penyedia (opsional)</label>
          <Input
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            placeholder="Contoh: BCA, GoPay, Bank Jago"
          />
        </div>

        {type === 'credit_card' && (
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Tanggal tagihan (1\u201331)</label>
            <Input
              inputMode="numeric"
              value={billingDay}
              onChange={(e) => setBillingDay(e.target.value.replace(/[^\d]/g, ''))}
            />
          </div>
        )}

        <Button onClick={handleSave} className="w-full" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          {saving ? 'Menyimpan\u2026' : 'Simpan'}
        </Button>
      </div>
    </Dialog>
  )
}
