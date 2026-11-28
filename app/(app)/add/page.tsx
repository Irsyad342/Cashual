'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Camera, Loader2, Mic, MicOff } from 'lucide-react'
import { AmountInput } from '@/components/app/amount-input'
import { CategoryPicker } from '@/components/app/category-picker'
import { Keypad } from '@/components/app/keypad'
import { PageHeader } from '@/components/app/page-header'
import { WalletPicker } from '@/components/app/wallet-picker'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs } from '@/components/ui/tabs'
import { useCategories, useWallets } from '@/hooks/use-cashual'
import { useVoice } from '@/hooks/use-voice'
import {
  createCategory,
  createTransaction,
  createTransfer,
  fetchTransaction,
  updateTransaction,
  uploadReceipt,
} from '@/lib/api'
import { COLOR_PALETTE } from '@/lib/constants'
import { toast } from '@/lib/toast'
import { cn, formatGrouped, todayISO } from '@/lib/utils'

type AddType = 'expense' | 'income' | 'transfer'

function AddInner() {
  const router = useRouter()
  const params = useSearchParams()
  const editId = params.get('edit')
  const typeParam = params.get('type') as AddType | null

  const { categories, refetch: refetchCats } = useCategories()
  const { wallets, balances } = useWallets()

  const [type, setType] = useState<AddType>(typeParam ?? 'expense')
  const [amountStr, setAmountStr] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [walletId, setWalletId] = useState('')
  const [destId, setDestId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [merchant, setMerchant] = useState('')
  const [fee, setFee] = useState(0)
  const [file, setFile] = useState<File | null>(null)
  const [loadingEdit, setLoadingEdit] = useState(false)
  const [saving, setSaving] = useState(false)

  const [addCatOpen, setAddCatOpen] = useState(false)
  const [catName, setCatName] = useState('')
  const [catColor, setCatColor] = useState(COLOR_PALETTE[5])

  const voice = useVoice((text) => setNote((n) => (n ? `${n} ${text}` : text)))

  const amount = useMemo(() => Number(amountStr || 0), [amountStr])

  // Mode edit: muat transaksi yang akan diubah.
  useEffect(() => {
    if (!editId) return
    setLoadingEdit(true)
    fetchTransaction(editId)
      .then((tx) => {
        if (!tx) return
        setType(tx.type)
        setAmountStr(String(tx.amount))
        setWalletId(tx.wallet_id ?? '')
        setDestId(tx.destination_wallet_id ?? '')
        setCategoryId(tx.category_id ?? null)
        setDate(tx.date)
        setNote(tx.note ?? '')
      })
      .finally(() => setLoadingEdit(false))
  }, [editId])

  // Saat pindah ke transfer, pilih otomatis dua dompet berbeda.
  useEffect(() => {
    if (type !== 'transfer') return
    const active = wallets.filter((w) => !w.is_archived)
    if (!walletId && active[0]) setWalletId(active[0].id)
    if ((!destId || destId === walletId) && active.length > 1) {
      const other = active.find((w) => w.id !== walletId)
      if (other) setDestId(other.id)
    }
  }, [type, wallets, walletId, destId])

  const selectedKind = type === 'income' ? 'income' : 'expense'

  async function handleAddCategory() {
    if (!catName.trim()) return
    try {
      const created = await createCategory({
        name: catName.trim(),
        kind: selectedKind,
        icon: 'tag',
        color: catColor,
      })
      await refetchCats()
      setCategoryId(created.id)
      setAddCatOpen(false)
      setCatName('')
      toast('Kategori ditambahkan.', 'success')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menambah kategori.', 'error')
    }
  }

  async function handleSave() {
    if (amount <= 0) {
      toast('Masukkan jumlah lebih besar dari nol.', 'error')
      return
    }
    setSaving(true)
    try {
      let txId: string | null = null
      if (editId) {
        await updateTransaction(editId, {
          amount,
          date,
          note: note.trim() || null,
          category_id: type === 'transfer' ? null : categoryId,
          wallet_id: walletId || undefined,
          destination_wallet_id: type === 'transfer' ? destId : null,
        })
        txId = editId
        toast('Transaksi diperbarui.', 'success')
      } else if (type === 'transfer') {
        if (!walletId || !destId) {
          toast('Pilih dompet sumber dan tujuan.', 'error')
          return
        }
        if (walletId === destId) {
          toast('Dompet sumber dan tujuan harus berbeda.', 'error')
          return
        }
        await createTransfer({ from: walletId, to: destId, amount, date, note, fee })
        toast('Transfer berhasil.', 'success')
      } else {
        if (!walletId) {
          toast('Pilih dompet dulu.', 'error')
          return
        }
        const tx = await createTransaction({
          type,
          wallet_id: walletId,
          category_id: categoryId,
          amount,
          date,
          note,
          merchant: merchant.trim() || null,
        })
        txId = tx.id
        toast(type === 'expense' ? 'Pengeluaran dicatat.' : 'Pemasukan dicatat.', 'success')
      }

      if (file && txId) {
        try {
          await uploadReceipt(txId, file)
        } catch (e) {
          toast(e instanceof Error ? e.message : 'Struk gagal diunggah.', 'error')
        }
      }

      router.push('/transactions')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menyimpan transaksi.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="pb-6">
      <PageHeader title={editId ? 'Ubah Transaksi' : 'Tambah Transaksi'} />

      {editId ? (
        <div className="mb-4 rounded-2xl bg-muted px-4 py-2.5 text-center text-sm font-semibold">
          {type === 'transfer' ? 'Transfer' : type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
        </div>
      ) : (
        <Tabs
          tabs={[
            { value: 'expense', label: 'Pengeluaran' },
            { value: 'income', label: 'Pemasukan' },
            { value: 'transfer', label: 'Transfer' },
          ]}
          value={type}
          onChange={(v) => setType(v)}
          className="mb-4"
        />
      )}

      {loadingEdit ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="space-y-5">
          {/* Tampilan jumlah */}
          <div className="rounded-3xl bg-foreground px-5 py-6 text-center text-background">
            <p className="text-xs font-medium uppercase tracking-wide opacity-70">Jumlah</p>
            <p className="mt-1 font-display text-4xl font-extrabold tabular-nums" suppressHydrationWarning>
              Rp{formatGrouped(amount)}
            </p>
            {type === 'transfer' && (
              <div className="mx-auto mt-3 max-w-52 text-left">
                <AmountInput
                  value={fee}
                  onChange={setFee}
                  placeholder="Biaya (opsional)"
                  className="[&_input]:h-9 [&_input]:bg-background/10 [&_input]:text-xs [&_input]:text-background [&_input]:placeholder:text-background/60 [&_span]:text-background/70"
                />
              </div>
            )}
          </div>

          <Keypad value={amountStr} onChange={setAmountStr} />

          {/* Kategori */}
          {type !== 'transfer' && (
            <section>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">Kategori</p>
              <CategoryPicker
                categories={categories}
                kind={selectedKind}
                value={categoryId}
                onChange={setCategoryId}
                onAdd={() => setAddCatOpen(true)}
              />
            </section>
          )}

          {/* Dompet */}
          {type === 'transfer' ? (
            <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
              <WalletPicker
                label="Dari dompet"
                wallets={wallets}
                balances={balances}
                value={walletId}
                onChange={setWalletId}
                excludeId={destId}
              />
              <WalletPicker
                label="Ke dompet"
                wallets={wallets}
                balances={balances}
                value={destId}
                onChange={setDestId}
                excludeId={walletId}
              />
            </div>
          ) : (
            <WalletPicker
              label="Dompet"
              wallets={wallets}
              balances={balances}
              value={walletId}
              onChange={setWalletId}
            />
          )}

          {/* Detail */}
          <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Tanggal</label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Merchant (opsional)</label>
                <Input
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  placeholder="Contoh: Indomaret"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Catatan</label>
              <div className="relative">
                <Input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Makan siang"
                  className="pr-11"
                />
                {voice.supported && (
                  <button
                    type="button"
                    onClick={voice.start}
                    aria-label="Isi catatan dengan suara"
                    className={cn(
                      'absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-2',
                      voice.listening
                        ? 'bg-destructive/15 text-destructive'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
                <Camera className="h-4 w-4 shrink-0" />
                <span className="truncate">{file ? file.name : 'Lampirkan struk (opsional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] ?? null)
                    e.target.value = ''
                  }}
                />
              </label>
              {file && (
                <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                  Hapus
                </Button>
              )}
            </div>
          </div>

          <Button className="w-full" size="lg" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            {saving ? 'Menyimpan\u2026' : editId ? 'Simpan Perubahan' : 'Simpan Transaksi'}
          </Button>
        </div>
      )}

      {/* Dialog kategori baru */}
      <Dialog open={addCatOpen} onClose={() => setAddCatOpen(false)} title="Kategori baru" side="center">
        <div className="space-y-4">
          <Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Nama kategori" />
          <div className="flex flex-wrap gap-2">
            {COLOR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Warna ${c}`}
                onClick={() => setCatColor(c)}
                className={cn(
                  'h-8 w-8 rounded-full ring-offset-2 ring-offset-card',
                  catColor === c && 'ring-2 ring-foreground'
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <Button className="w-full" onClick={handleAddCategory}>
            Tambah
          </Button>
        </div>
      </Dialog>
    </div>
  )
}

export default function AddPage() {
  return (
    <Suspense fallback={<Skeleton className="mt-4 h-96 w-full" />}>
      <AddInner />
    </Suspense>
  )
}
