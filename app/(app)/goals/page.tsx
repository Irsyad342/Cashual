'use client'

import { useState } from 'react'
import { CheckCircle2, Loader2, Pencil, PiggyBank, Plus, Trash2 } from 'lucide-react'
import { AmountInput } from '@/components/app/amount-input'
import { CatIcon } from '@/components/app/icon'
import { PageHeader } from '@/components/app/page-header'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useGoals } from '@/hooks/use-cashual'
import { addContribution, createGoal, deleteGoal, updateGoal } from '@/lib/api'
import { COLOR_PALETTE, ICON_CHOICES } from '@/lib/constants'
import { toast } from '@/lib/toast'
import { cn, daysUntil, formatDateID, formatIDR, todayISO } from '@/lib/utils'
import type { GoalWithProgress } from '@/hooks/use-cashual'
import type { SavingsGoal } from '@/lib/types'

export default function GoalsPage() {
  const { goals, loading, refetch } = useGoals()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<SavingsGoal | null>(null)
  const [deleting, setDeleting] = useState<GoalWithProgress | null>(null)
  const [contributing, setContributing] = useState<GoalWithProgress | null>(null)
  const [name, setName] = useState('')
  const [target, setTarget] = useState(0)
  const [targetDate, setTargetDate] = useState('')
  const [color, setColor] = useState(COLOR_PALETTE[0])
  const [icon, setIcon] = useState('target')
  const [contribAmount, setContribAmount] = useState(0)
  const [contribNote, setContribNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)

  function openAdd() {
    setEditing(null)
    setName('')
    setTarget(0)
    setTargetDate('')
    setColor(COLOR_PALETTE[0])
    setIcon('target')
    setDialogOpen(true)
  }

  function openEdit(g: SavingsGoal) {
    setEditing(g)
    setName(g.name)
    setTarget(g.target_amount)
    setTargetDate(g.target_date ?? '')
    setColor(g.color)
    setIcon(g.icon)
    setDialogOpen(true)
  }

  async function handleSave() {
    if (!name.trim()) {
      toast('Nama target wajib diisi.', 'error')
      return
    }
    if (target <= 0) {
      toast('Target nominal harus lebih besar dari nol.', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        target_amount: target,
        target_date: targetDate || null,
        color,
        icon,
      }
      if (editing) await updateGoal(editing.id, payload)
      else await createGoal(payload)
      toast(editing ? 'Target diperbarui.' : 'Target ditambahkan.', 'success')
      setDialogOpen(false)
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menyimpan target.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleContribute() {
    if (!contributing) return
    if (contribAmount <= 0) {
      toast('Nominal harus lebih besar dari nol.', 'error')
      return
    }
    setBusy(true)
    try {
      await addContribution(contributing, contribAmount, todayISO(), contribNote.trim() || null)
      toast('Setoran dicatat. Semangat!', 'success')
      setContributing(null)
      setContribAmount(0)
      setContribNote('')
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal mencatat setoran.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteGoal(deleting.id)
      toast('Target dihapus.', 'success')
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
        title="Target Tabungan"
        back={false}
        right={
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Baru
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : goals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Belum ada target. Tentukan target menabung pertamamu!
        </div>
      ) : (
        <div className="space-y-3 pb-4">
          {goals.map((g) => {
            const pct = g.target_amount
              ? Math.min(100, Math.round((g.contributed / g.target_amount) * 100))
              : 0
            const done = g.status === 'completed' || g.contributed >= g.target_amount
            const days = g.target_date ? daysUntil(g.target_date) : null
            const R = 26
            const C = 2 * Math.PI * R
            return (
              <div key={g.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-16 shrink-0">
                    <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
                      <circle cx="32" cy="32" r={R} fill="none" stroke="currentColor" className="text-muted" strokeWidth="6" />
                      <circle
                        cx="32"
                        cy="32"
                        r={R}
                        fill="none"
                        stroke={g.color}
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={C}
                        strokeDashoffset={C * (1 - pct / 100)}
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                      <span className="shrink-0" style={{ color: g.color }}>
                        <CatIcon name={g.icon} className="h-4 w-4" />
                      </span>
                      <span className="truncate">{g.name}</span>
                      {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {formatIDR(g.contributed)} / {formatIDR(g.target_amount)}
                    </p>
                    {g.target_date && (
                      <p className={cn('mt-0.5 text-xs', days !== null && days < 0 ? 'text-destructive' : 'text-muted-foreground')}>
                        Target {formatDateID(g.target_date, 'long')}
                        {days !== null && (days < 0 ? ' \u00b7 terlewat' : ` \u00b7 ${days} hari lagi`)}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <Button size="sm" onClick={() => setContributing(g)}>
                      <PiggyBank className="h-4 w-4" /> Setor
                    </Button>
                    <div className="flex">
                      <Button variant="ghost" size="icon" aria-label="Ubah target" onClick={() => openEdit(g)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Hapus target" onClick={() => setDeleting(g)}>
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

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title={editing ? 'Ubah target' : 'Target baru'}>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nama target</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Dana darurat" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nominal target</label>
            <AmountInput value={target} onChange={setTarget} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Tanggal target (opsional)</label>
            <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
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
                  className={cn('h-8 w-8 rounded-full ring-offset-2 ring-offset-card', color === c && 'ring-2 ring-foreground')}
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
          <Button className="w-full" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="animate-spin" />} Simpan
          </Button>
        </div>
      </Dialog>

      <Dialog open={!!contributing} onClose={() => setContributing(null)} title={`Setor ke \u201c${contributing?.name ?? ''}\u201d`}>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nominal setoran</label>
            <AmountInput value={contribAmount} onChange={setContribAmount} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Catatan (opsional)</label>
            <Input value={contribNote} onChange={(e) => setContribNote(e.target.value)} placeholder="Contoh: Setoran gajian" />
          </div>
          <Button className="w-full" onClick={handleContribute} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} Catat setoran
          </Button>
        </div>
      </Dialog>

      <Dialog open={!!deleting} onClose={() => setDeleting(null)} title="Hapus target?" side="center">
        <p className="text-sm text-muted-foreground">
          Target <span className="font-semibold text-foreground">{deleting?.name}</span> beserta seluruh riwayat setorannya akan dihapus permanen.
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
