'use client'

import { useState } from 'react'
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from 'lucide-react'
import { CatIcon } from '@/components/app/icon'
import { CountUp } from '@/components/app/count-up'
import { PageHeader } from '@/components/app/page-header'
import { WalletDialog, type WalletFormValues } from '@/components/app/wallet-dialog'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useWallets } from '@/hooks/use-cashual'
import { createWallet, deleteWallet, updateWallet } from '@/lib/api'
import { walletTypeIcon, walletTypeLabel } from '@/lib/constants'
import { toast } from '@/lib/toast'
import { formatIDR } from '@/lib/utils'
import type { Wallet } from '@/lib/types'

export default function WalletsPage() {
  const { wallets, balances, loading, refetch } = useWallets()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Wallet | null>(null)
  const [deleting, setDeleting] = useState<Wallet | null>(null)
  const [busy, setBusy] = useState(false)

  const active = wallets.filter((w) => !w.is_archived)
  const archived = wallets.filter((w) => w.is_archived)
  const total = Object.entries(balances)
    .filter(([id]) => active.some((w) => w.id === id))
    .reduce((s, [, v]) => s + v, 0)

  async function handleSubmit(values: WalletFormValues) {
    if (editing) {
      await updateWallet(editing.id, values)
      toast('Dompet diperbarui.', 'success')
    } else {
      await createWallet(values)
      toast('Dompet ditambahkan.', 'success')
    }
    setDialogOpen(false)
    setEditing(null)
    await refetch()
  }

  async function handleArchive(w: Wallet) {
    try {
      await updateWallet(w.id, { is_archived: !w.is_archived })
      toast(w.is_archived ? 'Dompet dipulihkan.' : 'Dompet diarsipkan.', 'success')
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal memperbarui dompet.', 'error')
    }
  }

  async function handleDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await deleteWallet(deleting.id)
      toast('Dompet dihapus.', 'success')
      setDeleting(null)
      await refetch()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menghapus dompet.', 'error')
    } finally {
      setBusy(false)
    }
  }

  function renderRow(w: Wallet) {
    return (
      <div key={w.id} className="flex items-center gap-2 rounded-2xl border border-border bg-card p-4">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${w.color}22`, color: w.color }}
        >
          <CatIcon name={walletTypeIcon(w.type)} className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{w.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {walletTypeLabel(w.type)}
            {w.provider ? ` \u00b7 ${w.provider}` : ''}
            {w.type === 'credit_card' && w.billing_day ? ` \u00b7 tagihan tgl ${w.billing_day}` : ''}
          </p>
        </div>
        <p className="shrink-0 text-sm font-bold tabular-nums">{formatIDR(balances[w.id] ?? 0)}</p>
        <div className="flex shrink-0">
          <Button
            variant="ghost"
            size="icon"
            aria-label={w.is_archived ? 'Pulihkan dompet' : 'Arsipkan dompet'}
            onClick={() => handleArchive(w)}
          >
            {w.is_archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Ubah ${w.name}`}
            onClick={() => {
              setEditing(w)
              setDialogOpen(true)
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" aria-label={`Hapus ${w.name}`} onClick={() => setDeleting(w)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Dompet"
        back={false}
        right={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus className="h-4 w-4" /> Baru
          </Button>
        }
      />

      <section className="mb-5 rounded-3xl bg-foreground p-5 text-background">
        <p className="text-xs font-medium uppercase tracking-wide opacity-70">Total saldo aktif</p>
        <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
          {loading ? '\u2014' : <CountUp value={total} format={formatIDR} />}
        </p>
      </section>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : active.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Belum ada dompet aktif. Tekan <span className="font-semibold text-foreground">Baru</span> untuk
          menambah.
        </div>
      ) : (
        <div className="space-y-3">{active.map(renderRow)}</div>
      )}

      {archived.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 flex items-center gap-1.5 font-display text-sm font-bold text-muted-foreground">
            <Archive className="h-4 w-4" /> Diarsipkan
          </h2>
          <div className="space-y-3 opacity-70">{archived.map(renderRow)}</div>
        </section>
      )}

      <WalletDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false)
          setEditing(null)
        }}
        initial={editing}
        onSubmit={handleSubmit}
      />

      <Dialog open={!!deleting} onClose={() => setDeleting(null)} title="Hapus dompet?" side="center">
        <p className="text-sm text-muted-foreground">
          Dompet <span className="font-semibold text-foreground">{deleting?.name}</span> akan dihapus
          permanen. Dompet yang masih dipakai transaksi tidak bisa dihapus.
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
