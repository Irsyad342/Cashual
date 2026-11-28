'use client'

import { useState } from 'react'
import { Loader2, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { AmountInput } from '@/components/app/amount-input'
import { PageHeader } from '@/components/app/page-header'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useCategories, useRecurring, useWallets } from '@/hooks/use-cashual'
import { createRecurring, deleteRecurring, updateRecurring } from '@/lib/api'
import { FREQUENCY_LABEL } from '@/lib/constants'
import { postRecurringNow } from '@/lib/recurring'
import { toast } from '@/lib/toast'
import { cn, formatDateID, formatIDR, todayISO } from '@/lib/utils'
import type { RecurringTransaction } from '@/lib/types'

export default function RecurringPage() {
  const { recurring, loading, refetch } = useRecurring()
  const { wallets } = useWallets()
  const { categories } = useCategories()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringTransaction | null>(null)
  const [deleting, setDeleting] = useState<RecurringTransaction | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<'expense' | 'income'>('expense')
  const [amount, setAmount] = useState(0)
  const [walletId, setWalletId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [note, setNote] = useState('')
  const [frequency, setFrequency] = useState<RecurringTransaction['frequency']>('monthly')
  const [intervalCount, setIntervalCount] = useState('1')
  const [nextDate, setNextDate] = useState(todayISO())
  const [endDate, setEndDate] = useState('')
  const [autoPost, setAutoPost] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)

  function openAdd() {
    setEditing(null)
    setName('')
    setType('expense')
    setAmount(0)
    setWalletId(wallets.find((w) => !w.is_archived)?.id ?? '')
    setCategoryId('')
    setNote('')
    setFrequency('monthly')
    setIntervalCount('1')
    setNextDate(todayISO())
    setEndDate('')
    setAutoPost(true)
    setDialogOpen(true)
  }

  function openEdit(r: RecurringTransaction) {
    setEditing(r)
    setName(r.name)
    setType(r.type)
    setAmount(r.amount)
    setWalletId(r.wallet_id ?? '')
    setCategoryId(r.category_id ?? '')
    setNote(r.note ?? '')
    setFrequency(r.frequency)
    setIntervalCount(String(r.interval_count))
    setNextDate(r.next_due_date)
    setEndDate(r.end_date ?? '')
    setAutoPost(r.auto_post)
    setDialogOpen(true)
  }

  async function handleSave() {
    if (!name.trim()) {
      toast('Nama transaksi rutin wajib diisi.', 'error')
      return
    }
    if (amount <= 0) {
      toast('Nominal harus lebih besar dari nol.', 'error')
      return
    }
    if (!walletId) {
      toast('Pilih dompet dulu.', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        type,
        amount,
        wallet_id: walletId,
        category_id: categoryId || null,
        note: note.trim() || null,
        frequency,
        interval_count: Math.max(1, Number(intervalCount) || 1),
        next_due_date: nextDate,
        end_date: endDate || null,
        auto_post: autoPost,
      }
      if (editing) await updateRecurring(editing.id, payload)
      else await createRecurring(payload)
      toast(editing ? 'Transaksi rutin diperbarui.' : 'Transaksi rutin ditambahkan.', 'success')
      setDialogOpen(false)
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menyimpan.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(r: RecurringTransaction) {
    setBusy(true)
    try {
      await updateRecurring(r.id, { is_active: !r.is_active })
      toast(r.is_active ? 'Transaksi rutin dinonaktifkan.' : 'Transaksi rutin diaktifkan.', 'success')
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal memperbarui.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleRunNow(r: RecurringTransaction) {
    setBusy(true)
    try {
      await postRecurringNow(r)
      toast('Transaksi dibuat untuk hari ini.', 'success')
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menjalankan.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteRecurring(deleting.id)
      toast('Transaksi rutin dihapus.', 'success')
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
        title="Transaksi Rutin"
        back={false}
        right={
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Baru
          </Button>
        }
      />

      <p className="mb-3 text-xs text-muted-foreground">
        Transaksi dengan posting otomatis aktif akan dibuat sendiri saat jatuh tempo (dicek saat beranda dibuka).
      </p>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : recurring.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Belum ada transaksi rutin. Cocok untuk gaji, sewa, langganan, atau tabungan rutin.
        </div>
      ) : (
        <div className="space-y-3 pb-4">
          {recurring.map((r) => (
            <div
              key={r.id}
              className={cn('rounded-2xl border border-border bg-card p-4', !r.is_active && 'opacity-60')}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                    r.type === 'income' ? 'bg-success/15 text-success' : 'bg-destructive/10 text-destructive'
                  )}
                >
                  <Play className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{r.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {FREQUENCY_LABEL[r.frequency] ?? r.frequency}
                    {r.interval_count > 1 ? ` (tiap ${r.interval_count})` : ''} \u00b7 berikutnya{' '}
                    {formatDateID(r.next_due_date, 'long')}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-medium',
                        r.type === 'income' ? 'bg-success/15 text-success' : 'bg-destructive/10 text-destructive'
                      )}
                    >
                      {r.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                    </span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                      {r.auto_post ? 'Posting otomatis' : 'Manual'}
                    </span>
                    {!r.is_active && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">Nonaktif</span>
                    )}
                  </div>
                </div>
                <p
                  className={cn(
                    'shrink-0 text-sm font-bold tabular-nums',
                    r.type === 'income' ? 'text-success' : 'text-destructive'
                  )}
                >
                  {r.type === 'income' ? '+' : '\u2212'}
                  {formatIDR(r.amount)}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={r.is_active}
                    onChange={() => handleToggle(r)}
                    disabled={busy}
                    aria-label="Aktifkan transaksi rutin"
                    className="h-4 w-4 accent-[#C6FF00]"
                  />
                  Aktif
                </label>
                <div className="flex gap-1">
                  <Button variant="secondary" size="sm" onClick={() => handleRunNow(r)} disabled={busy}>
                    <Play className="h-3.5 w-3.5" /> Jalankan
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Ubah" onClick={() => openEdit(r)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Hapus" onClick={() => setDeleting(r)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title={editing ? 'Ubah transaksi rutin' : 'Transaksi rutin baru'}>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nama</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Langganan Netflix" />
          </div>
          <div className="flex gap-1 rounded-xl bg-muted p-1">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={cn(
                  'flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-all',
                  type === t ? 'bg-card shadow-sm' : 'text-muted-foreground'
                )}
              >
                {t === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nominal</label>
            <AmountInput value={amount} onChange={setAmount} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Dompet</label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                aria-label="Dompet transaksi rutin"
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
              >
                <option value="">Pilih dompet</option>
                {wallets.filter((w) => !w.is_archived).map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                aria-label="Kategori transaksi rutin"
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
              >
                <option value="">Pilih kategori</option>
                {categories.filter((c) => c.kind === type).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Frekuensi</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurringTransaction['frequency'])}
                aria-label="Frekuensi"
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
              >
                {Object.entries(FREQUENCY_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tiap (interval)</label>
              <Input
                inputMode="numeric"
                value={intervalCount}
                onChange={(e) => setIntervalCount(e.target.value.replace(/[^\d]/g, ''))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Mulai / jatuh tempo</label>
              <Input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Berakhir (opsional)</label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <label className="flex items-center justify-between rounded-xl bg-muted/60 px-3.5 py-3 text-sm">
            <span>
              Posting otomatis
              <span className="block text-xs text-muted-foreground">Buat transaksi sendiri saat jatuh tempo</span>
            </span>
            <input
              type="checkbox"
              checked={autoPost}
              onChange={(e) => setAutoPost(e.target.checked)}
              aria-label="Posting otomatis"
              className="h-4 w-4 accent-[#C6FF00]"
            />
          </label>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Catatan</label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Keterangan" />
          </div>
          <Button className="w-full" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="animate-spin" />} Simpan
          </Button>
        </div>
      </Dialog>

      <Dialog open={!!deleting} onClose={() => setDeleting(null)} title="Hapus transaksi rutin?" side="center">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{deleting?.name}</span> akan dihapus permanen. Transaksi yang
          sudah dibuat tidak ikut terhapus.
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
