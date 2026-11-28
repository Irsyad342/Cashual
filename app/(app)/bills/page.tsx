'use client'

import { useMemo, useState } from 'react'
import { CheckCircle2, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { AmountInput } from '@/components/app/amount-input'
import { PageHeader } from '@/components/app/page-header'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useBills, useCategories, useWallets } from '@/hooks/use-cashual'
import { createBill, deleteBill, payBill, updateBill } from '@/lib/api'
import { REPEAT_LABEL } from '@/lib/constants'
import { toast } from '@/lib/toast'
import { cn, daysUntil, formatDateID, formatIDR, todayISO } from '@/lib/utils'
import type { BillReminder } from '@/lib/types'

export default function BillsPage() {
  const { bills, loading, refetch } = useBills()
  const { categories } = useCategories()
  const { wallets } = useWallets()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<BillReminder | null>(null)
  const [deleting, setDeleting] = useState<BillReminder | null>(null)
  const [paying, setPaying] = useState<BillReminder | null>(null)
  const [payWallet, setPayWallet] = useState('')
  const [name, setName] = useState('')
  const [amount, setAmount] = useState(0)
  const [categoryId, setCategoryId] = useState('')
  const [walletId, setWalletId] = useState('')
  const [dueDate, setDueDate] = useState(todayISO())
  const [repeat, setRepeat] = useState<BillReminder['repeat']>('monthly')
  const [notify, setNotify] = useState('3')
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)

  const sorted = useMemo(() => {
    return [...bills].sort((a, b) => {
      if (a.is_paid !== b.is_paid) return a.is_paid ? 1 : -1
      return a.due_date.localeCompare(b.due_date)
    })
  }, [bills])

  function openAdd() {
    setEditing(null)
    setName('')
    setAmount(0)
    setCategoryId('')
    setWalletId('')
    setDueDate(todayISO())
    setRepeat('monthly')
    setNotify('3')
    setDialogOpen(true)
  }

  function openEdit(b: BillReminder) {
    setEditing(b)
    setName(b.name)
    setAmount(b.amount ?? 0)
    setCategoryId(b.category_id ?? '')
    setWalletId(b.wallet_id ?? '')
    setDueDate(b.due_date)
    setRepeat(b.repeat)
    setNotify(String(b.notify_days_before))
    setDialogOpen(true)
  }

  async function handleSave() {
    if (!name.trim()) {
      toast('Nama tagihan wajib diisi.', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        amount,
        category_id: categoryId || null,
        wallet_id: walletId || null,
        due_date: dueDate,
        repeat,
        notify_days_before: Math.min(30, Math.max(0, Number(notify) || 0)),
        notes: null,
      }
      if (editing) await updateBill(editing.id, payload)
      else await createBill(payload)
      toast(editing ? 'Tagihan diperbarui.' : 'Tagihan ditambahkan.', 'success')
      setDialogOpen(false)
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menyimpan tagihan.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function openPay(b: BillReminder) {
    setPaying(b)
    setPayWallet(b.wallet_id ?? wallets.find((w) => !w.is_archived)?.id ?? '')
  }

  async function handlePay() {
    if (!paying) return
    if (!payWallet) {
      toast('Pilih dompet pembayaran.', 'error')
      return
    }
    setBusy(true)
    try {
      await payBill(paying, payWallet, todayISO())
      toast('Tagihan dibayar & tercatat sebagai pengeluaran.', 'success')
      setPaying(null)
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal membayar tagihan.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteBill(deleting.id)
      toast('Tagihan dihapus.', 'success')
      setDeleting(null)
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menghapus.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Tagihan"
        back={false}
        right={
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Baru
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Belum ada tagihan. Tambahkan tagihan rutin seperti listrik, internet, atau cicilan.
        </div>
      ) : (
        <div className="space-y-3 pb-4">
          {sorted.map((b) => {
            const days = daysUntil(b.due_date)
            const soon = !b.is_paid && days >= 0 && days <= b.notify_days_before
            const overdue = !b.is_paid && days < 0
            return (
              <div
                key={b.id}
                className={cn(
                  'rounded-2xl border bg-card p-4',
                  overdue ? 'border-destructive/50' : soon ? 'border-[#FFB74D]/60' : 'border-border',
                  b.is_paid && 'opacity-60'
                )}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                      b.is_paid ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground'
                    )}
                  >
                    <CheckCircle2 className={cn('h-5 w-5', !b.is_paid && 'opacity-40')} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{b.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Jatuh tempo {formatDateID(b.due_date, 'long')}
                      {!b.is_paid &&
                        (days < 0
                          ? ` \u00b7 terlewat ${Math.abs(days)} hari`
                          : days === 0
                            ? ' \u00b7 hari ini!'
                            : ` \u00b7 ${days} hari lagi`)}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                        {REPEAT_LABEL[b.repeat] ?? b.repeat}
                      </span>
                      {soon && (
                        <span className="rounded-full bg-[#FFB74D]/20 px-2 py-0.5 text-[10px] font-semibold text-[#B97A00]">
                          Ingatkan
                        </span>
                      )}
                      {overdue && (
                        <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-semibold text-destructive">
                          Terlewat
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <p className="text-sm font-bold tabular-nums">{b.amount ? formatIDR(b.amount) : ''}</p>
                    <div className="flex">
                      {!b.is_paid && (
                        <Button size="sm" onClick={() => openPay(b)}>
                          Bayar
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" aria-label="Ubah tagihan" onClick={() => openEdit(b)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Hapus tagihan" onClick={() => setDeleting(b)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title={editing ? 'Ubah tagihan' : 'Tagihan baru'}>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nama tagihan</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Listrik PLN" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nominal</label>
            <AmountInput value={amount} onChange={setAmount} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Jatuh tempo</label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Pengulangan</label>
              <select
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as BillReminder['repeat'])}
                aria-label="Pengulangan tagihan"
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
              >
                {Object.entries(REPEAT_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                aria-label="Kategori tagihan"
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
              >
                <option value="">Pilih kategori</option>
                {categories.filter((c) => c.kind === 'expense').map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Dompet</label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                aria-label="Dompet tagihan"
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
              >
                <option value="">Pilih dompet</option>
                {wallets.filter((w) => !w.is_archived).map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Ingatkan H-berapa hari (0\u201330)</label>
            <Input
              inputMode="numeric"
              value={notify}
              onChange={(e) => setNotify(e.target.value.replace(/[^\d]/g, ''))}
            />
          </div>
          <Button className="w-full" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="animate-spin" />} Simpan
          </Button>
        </div>
      </Dialog>

      <Dialog open={!!paying} onClose={() => setPaying(null)} title={`Bayar \u201c${paying?.name ?? ''}\u201d`}>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Pembayaran akan otomatis tercatat sebagai transaksi pengeluaran pada dompet pilihan.
          </p>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Dompet pembayaran</label>
            <select
              value={payWallet}
              onChange={(e) => setPayWallet(e.target.value)}
              aria-label="Dompet pembayaran"
              className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
            >
              <option value="">Pilih dompet</option>
              {wallets.filter((w) => !w.is_archived).map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          {paying?.amount ? (
            <p className="rounded-xl bg-muted px-3.5 py-2.5 text-sm">
              Nominal: <span className="font-bold tabular-nums">{formatIDR(paying.amount)}</span>
            </p>
          ) : null}
          <Button className="w-full" onClick={handlePay} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} Tandai lunas
          </Button>
        </div>
      </Dialog>

      <Dialog open={!!deleting} onClose={() => setDeleting(null)} title="Hapus tagihan?" side="center">
        <p className="text-sm text-muted-foreground">
          Tagihan <span className="font-semibold text-foreground">{deleting?.name}</span> akan dihapus permanen.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setDeleting(null)}>
            Batal
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={busy}>
            {busy ? 'Menghapus\u2026' : 'Hapus'}
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
