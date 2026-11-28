'use client'

import { useMemo, useState } from 'react'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { AmountInput } from '@/components/app/amount-input'
import { CatIcon } from '@/components/app/icon'
import { PageHeader } from '@/components/app/page-header'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { useBudgets, useCategories, useTransactions } from '@/hooks/use-cashual'
import { createBudget, deleteBudget, updateBudget } from '@/lib/api'
import { toast } from '@/lib/toast'
import { cn, currentMonthKey, formatIDR, todayISO } from '@/lib/utils'
import type { Budget } from '@/lib/types'

function progressColor(pct: number) {
  if (pct >= 100) return 'bg-destructive'
  if (pct >= 90) return 'bg-destructive/70'
  if (pct >= 75) return 'bg-[#FFB74D]'
  return 'bg-success'
}

export default function BudgetsPage() {
  const month = currentMonthKey()
  const { budgets, loading, refetch } = useBudgets()
  const { categories } = useCategories()
  const { transactions } = useTransactions(month)

  const spentByCat = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of transactions) {
      if (t.type !== 'expense' || !t.category_id) continue
      map.set(t.category_id, (map.get(t.category_id) ?? 0) + t.amount)
    }
    return map
  }, [transactions])

  function spentOf(b: Budget) {
    return b.category_id
      ? (spentByCat.get(b.category_id) ?? 0)
      : [...spentByCat.values()].reduce((a, v) => a + v, 0)
  }

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0)
  const totalSpent = budgets.reduce((s, b) => s + spentOf(b), 0)
  const totalPct = totalBudget ? (totalSpent / totalBudget) * 100 : 0

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Budget | null>(null)
  const [deleting, setDeleting] = useState<Budget | null>(null)
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState(0)
  const [startDate, setStartDate] = useState(todayISO())
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)

  function openAdd() {
    setEditing(null)
    setName('')
    setCategoryId('')
    setAmount(0)
    setStartDate(todayISO())
    setDialogOpen(true)
  }

  function openEdit(b: Budget) {
    setEditing(b)
    setName(b.name)
    setCategoryId(b.category_id ?? '')
    setAmount(b.amount)
    setStartDate(b.start_date)
    setDialogOpen(true)
  }

  async function handleSave() {
    if (!name.trim()) {
      toast('Nama anggaran wajib diisi.', 'error')
      return
    }
    if (amount <= 0) {
      toast('Batas anggaran harus lebih besar dari nol.', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        category_id: categoryId || null,
        amount,
        start_date: startDate,
      }
      if (editing) await updateBudget(editing.id, payload)
      else await createBudget(payload)
      toast(editing ? 'Anggaran diperbarui.' : 'Anggaran ditambahkan.', 'success')
      setDialogOpen(false)
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menyimpan anggaran.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteBudget(deleting.id)
      toast('Anggaran dihapus.', 'success')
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
        title="Anggaran"
        right={
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Baru
          </Button>
        }
      />

      <section className="mb-5 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Terpakai bulan ini</span>
          <span className="font-bold tabular-nums">
            {formatIDR(totalSpent)} <span className="text-muted-foreground">/ {formatIDR(totalBudget)}</span>
          </span>
        </div>
        <Progress className="mt-2" value={totalPct} barClassName={progressColor(totalPct)} />
        <p className="mt-2 text-xs text-muted-foreground">
          Sisa {formatIDR(Math.max(0, totalBudget - totalSpent))} dari total anggaran.
        </p>
      </section>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : budgets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Belum ada anggaran. Tetapkan batas pengeluaran per kategori agar tidak berlebihan.
        </div>
      ) : (
        <div className="space-y-3 pb-4">
          {budgets.map((b) => {
            const cat = categories.find((c) => c.id === b.category_id)
            const spent = spentOf(b)
            const pct = b.amount ? Math.round((spent / b.amount) * 100) : 0
            return (
              <div key={b.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: `${cat?.color ?? '#A8B0A3'}22`,
                      color: cat?.color ?? '#A8B0A3',
                    }}
                  >
                    <CatIcon name={cat?.icon ?? 'target'} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{b.name}</p>
                    <p className="text-xs text-muted-foreground">{cat?.name ?? 'Semua kategori'}</p>
                  </div>
                  <div className="flex shrink-0">
                    <Button variant="ghost" size="icon" aria-label="Ubah anggaran" onClick={() => openEdit(b)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Hapus anggaran" onClick={() => setDeleting(b)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
                <Progress className="mt-3" value={pct} barClassName={progressColor(pct)} />
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="tabular-nums text-muted-foreground">
                    {formatIDR(spent)} / {formatIDR(b.amount)}
                  </span>
                  <span className={cn('font-bold', pct >= 90 ? 'text-destructive' : 'text-foreground')}>
                    {pct}%
                    {pct >= 100 ? ' \u00b7 terlampaui!' : pct >= 90 ? ' \u00b7 hampir habis!' : ''}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? 'Ubah anggaran' : 'Anggaran baru'}
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nama</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Jajan bulanan" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Kategori</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Kategori anggaran"
              className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
            >
              <option value="">Semua kategori (keseluruhan)</option>
              {categories
                .filter((c) => c.kind === 'expense')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Batas per bulan</label>
            <AmountInput value={amount} onChange={setAmount} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Mulai berlaku</label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <Button className="w-full" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="animate-spin" />} Simpan
          </Button>
        </div>
      </Dialog>

      <Dialog open={!!deleting} onClose={() => setDeleting(null)} title="Hapus anggaran?" side="center">
        <p className="text-sm text-muted-foreground">
          Anggaran <span className="font-semibold text-foreground">{deleting?.name}</span> akan dihapus permanen.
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
