'use client'

import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, Pencil, Trash2 } from 'lucide-react'
import { AmountInput } from '@/components/app/amount-input'
import { CatIcon } from '@/components/app/icon'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useCategories, useWallets } from '@/hooks/use-cashual'
import {
  deleteReceipt,
  deleteTransaction,
  fetchTransaction,
  getReceiptUrl,
  updateTransaction,
  uploadReceipt,
} from '@/lib/api'
import { toast } from '@/lib/toast'
import { formatDateID, formatIDR } from '@/lib/utils'
import type { TxJoined } from '@/lib/types'

const COLOR = { expense: '#EF5350', income: '#25A56A', transfer: '#A8B0A3' } as const
const TYPE_LABEL = { expense: 'Pengeluaran', income: 'Pemasukan', transfer: 'Transfer' } as const

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}

export function TxDetailSheet({
  tx,
  open,
  onClose,
  onChanged,
}: {
  tx: TxJoined | null
  open: boolean
  onClose: () => void
  onChanged: () => void | Promise<void>
}) {
  const { categories } = useCategories()
  const { wallets } = useWallets()
  const [current, setCurrent] = useState<TxJoined | null>(null)
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState(0)
  const [date, setDate] = useState('')
  const [note, setNote] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  // Sinkronkan salinan segar saat sheet dibuka / setelah data berubah.
  useEffect(() => {
    if (!open || !tx) {
      setCurrent(null)
      return
    }
    setCurrent(tx)
    fetchTransaction(tx.id)
      .then((fresh) => fresh && setCurrent(fresh))
      .catch(() => undefined)
  }, [open, tx])

  useEffect(() => {
    const path = current?.receipt_path
    if (!path) {
      setReceiptUrl(null)
      return
    }
    let alive = true
    getReceiptUrl(path)
      .then((url) => alive && setReceiptUrl(url))
      .catch(() => alive && setReceiptUrl(null))
    return () => {
      alive = false
    }
  }, [current?.receipt_path])

  useEffect(() => {
    if (!open || !current) return
    setAmount(current.amount)
    setDate(current.date)
    setNote(current.note ?? '')
    setCategoryId(current.category_id ?? '')
    setEditing(false)
    setConfirmDelete(false)
  }, [open, current])

  if (!current) return null
  const c = current
  const color = COLOR[c.type]

  async function refresh() {
    await onChanged()
    if (c) {
      const fresh = await fetchTransaction(c.id).catch(() => null)
      if (fresh) setCurrent(fresh)
    }
  }

  async function handleUpload(file: File) {
    setUploading(true)
    try {
      await uploadReceipt(c.id, file)
      toast('Struk tersimpan.', 'success')
      await refresh()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal mengunggah struk.', 'error')
    } finally {
      setUploading(false)
    }
  }

  async function handleDeleteReceipt() {
    if (!c.receipt_path) return
    setBusy(true)
    try {
      await deleteReceipt(c.id, c.receipt_path)
      toast('Struk dihapus.', 'success')
      await refresh()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menghapus struk.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setBusy(true)
    try {
      await deleteTransaction(c.id)
      toast('Transaksi dihapus.', 'success')
      setConfirmDelete(false)
      await onChanged()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menghapus.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveEdit() {
    if (amount <= 0) {
      toast('Jumlah harus lebih besar dari nol.', 'error')
      return
    }
    setBusy(true)
    try {
      await updateTransaction(c.id, {
        amount,
        date,
        note: note.trim() || null,
        category_id: c.type === 'transfer' ? null : categoryId || null,
      })
      toast('Transaksi diperbarui.', 'success')
      setEditing(false)
      await refresh()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menyimpan.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Dialog open={open && !editing && !confirmDelete} onClose={onClose} title="Detail transaksi">
        <div className="space-y-4">
          <div className="text-center">
            <span
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
              style={{
                backgroundColor: `${color}22`,
                color,
              }}
            >
              <CatIcon
                name={c.type === 'transfer' ? 'arrow-left-right' : (c.category?.icon ?? 'tag')}
                className="h-6 w-6"
              />
            </span>
            <p className="mt-2 font-display text-2xl font-extrabold tabular-nums" style={{ color }}>
              {formatIDR(c.amount)}
            </p>
            <span className="mt-1 inline-block rounded-full bg-muted px-3 py-1 text-xs font-semibold">
              {TYPE_LABEL[c.type]}
            </span>
          </div>

          <dl className="space-y-2.5 rounded-2xl border border-border p-3.5 text-sm">
            <Row label="Tanggal" value={formatDateID(c.date, 'full')} />
            <Row label="Dompet" value={c.wallet?.name ?? '-'} />
            {c.destination && <Row label="Dompet tujuan" value={c.destination.name} />}
            {c.category && <Row label="Kategori" value={c.category.name} />}
            {c.merchant && <Row label="Merchant" value={c.merchant.name} />}
            {c.note && <Row label="Catatan" value={c.note} />}
          </dl>

          <div className="rounded-2xl border border-border p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">Struk</p>
              {!c.receipt_path && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  Unggah
                </Button>
              )}
            </div>
            {c.receipt_path && receiptUrl ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={receiptUrl}
                  alt="Struk transaksi"
                  className="max-h-72 w-full rounded-xl object-contain"
                />
                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" onClick={handleDeleteReceipt} disabled={busy}>
                    <Trash2 className="h-4 w-4 text-destructive" /> Hapus struk
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Belum ada struk untuk transaksi ini.</p>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleUpload(f)
                e.target.value = ''
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil className="h-4 w-4" /> Ubah
            </Button>
            <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" /> Hapus
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={open && editing} onClose={() => setEditing(false)} title="Ubah transaksi">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Jumlah</label>
            <AmountInput value={amount} onChange={setAmount} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Tanggal</label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {c.type !== 'transfer' && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
              >
                <option value="">Pilih kategori</option>
                {categories
                  .filter((cat) => cat.kind === c.type)
                  .map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Catatan</label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Keterangan" />
          </div>
          <Button className="w-full" onClick={handleSaveEdit} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} Simpan perubahan
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={open && confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Hapus transaksi?"
        side="center"
      >
        <p className="text-sm text-muted-foreground">
          Transaksi akan dihapus permanen, termasuk struk terkait.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
            Batal
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={busy}>
            {busy ? 'Menghapus\u2026' : 'Hapus'}
          </Button>
        </div>
      </Dialog>
    </>
  )
}
