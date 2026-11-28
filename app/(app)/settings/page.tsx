'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Database,
  Download,
  FileText,
  LogOut,
  Monitor,
  Moon,
  PiggyBank,
  ReceiptText,
  Repeat,
  Sun,
  Target,
  Upload,
  UserRound,
  Wallet2,
} from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { useTheme } from '@/components/theme-provider'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useProfile, useWallets } from '@/hooks/use-cashual'
import { fetchTransactionsAll, updateProfile } from '@/lib/api'
import { APP_VERSION } from '@/lib/constants'
import { exportBackup, exportTransactionsCSV, restoreBackup } from '@/lib/export'
import { importRows, parseCSVText } from '@/lib/import-csv'
import { createClient } from '@/lib/supabase/client'
import { toast } from '@/lib/toast'
import { cn, initialName } from '@/lib/utils'

export default function SettingsPage() {
  const router = useRouter()
  const { profile, refetch: refetchProfile } = useProfile()
  const { theme, setTheme } = useTheme()
  const { wallets } = useWallets()

  const [fullName, setFullName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [pendingCsv, setPendingCsv] = useState<File | null>(null)
  const [pendingRestore, setPendingRestore] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const csvRef = useRef<HTMLInputElement>(null)
  const restoreRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setFullName(profile?.full_name ?? '')
  }, [profile])

  async function handleSaveProfile() {
    setSavingProfile(true)
    try {
      await updateProfile({ full_name: fullName.trim() })
      toast('Profil disimpan.', 'success')
      await refetchProfile()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal menyimpan profil.', 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleExportCSV() {
    try {
      const txs = await fetchTransactionsAll()
      exportTransactionsCSV(txs)
      toast('CSV transaksi diunduh.', 'success')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal mengekspor CSV.', 'error')
    }
  }

  async function handleExportBackup() {
    try {
      await exportBackup()
      toast('Backup JSON diunduh.', 'success')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal membuat backup.', 'error')
    }
  }

  async function handleImportConfirm() {
    if (!pendingCsv) return
    setBusy(true)
    try {
      const text = await pendingCsv.text()
      const rows = parseCSVText(text)
      const { imported, failed } = await importRows(rows)
      toast(
        `Impor selesai: ${imported} berhasil${failed ? `, ${failed} gagal` : ''}.`,
        failed ? 'info' : 'success'
      )
      setPendingCsv(null)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal mengimpor CSV.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleRestoreConfirm() {
    if (!pendingRestore) return
    setBusy(true)
    try {
      const text = await pendingRestore.text()
      await restoreBackup(text)
      toast('Data dipulihkan dari backup.', 'success')
      setPendingRestore(null)
      router.refresh()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Gagal memulihkan backup.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const services = [
    { href: '/wallets', label: 'Dompet', icon: Wallet2 },
    { href: '/budgets', label: 'Anggaran', icon: Target },
    { href: '/goals', label: 'Target', icon: PiggyBank },
    { href: '/bills', label: 'Tagihan', icon: ReceiptText },
    { href: '/recurring', label: 'Rutin', icon: Repeat },
    { href: '/reports', label: 'Laporan', icon: FileText },
  ]

  return (
    <div className="pb-4">
      <PageHeader title="Profil & Pengaturan" back={false} />

      {/* Profil */}
      <section className="mb-4 rounded-3xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary font-display text-base font-extrabold text-primary-foreground">
            {initialName(profile?.full_name)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold">
              {profile?.full_name || 'Cashual User'}
            </p>
            <p className="text-xs text-muted-foreground">
              {wallets.filter((w) => !w.is_archived).length} dompet aktif \u00b7 IDR \u00b7 Asia/Jakarta
            </p>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <Input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nama tampilan"
            aria-label="Nama tampilan"
          />
          <Button className="w-full" onClick={handleSaveProfile} disabled={savingProfile}>
            <UserRound className="h-4 w-4" /> {savingProfile ? 'Menyimpan\u2026' : 'Simpan nama'}
          </Button>
        </div>
      </section>

      {/* Tampilan */}
      <section className="mb-4 rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 font-display text-sm font-bold">Tampilan</h2>
        <div className="flex gap-1 rounded-xl bg-muted p-1">
          {([
            { v: 'system', label: 'Sistem', icon: Monitor },
            { v: 'light', label: 'Terang', icon: Sun },
            { v: 'dark', label: 'Gelap', icon: Moon },
          ] as const).map((t) => (
            <button
              key={t.v}
              type="button"
              onClick={() => {
                setTheme(t.v)
                // Kolom theme di DB hanya menerima dark/light; "system" hanya lokal.
                if (t.v !== 'system') updateProfile({ theme: t.v }).catch(() => undefined)
              }}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all',
                theme === t.v ? 'bg-card shadow-sm' : 'text-muted-foreground'
              )}
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>
        <label className="mt-3 flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2.5 text-sm">
          <span>
            Sembunyikan saldo di beranda
            <span className="block text-xs text-muted-foreground">Tampil sebagai \u2022\u2022\u2022 untuk privasi</span>
          </span>
          <input
            type="checkbox"
            checked={profile?.hide_balances ?? false}
            onChange={async (e) => {
              try {
                await updateProfile({ hide_balances: e.target.checked })
                await refetchProfile()
              } catch {
                toast('Gagal mengubah pengaturan.', 'error')
              }
            }}
            aria-label="Sembunyikan saldo"
            className="h-4 w-4 accent-[#C6FF00]"
          />
        </label>
      </section>

      {/* Layanan */}
      <section className="mb-4 grid grid-cols-3 gap-2">
        {services.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card py-4"
          >
            <s.icon className="h-5 w-5" />
            <span className="text-xs font-semibold">{s.label}</span>
          </Link>
        ))}
      </section>

      {/* Data & backup */}
      <section className="mb-4 rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 flex items-center gap-1.5 font-display text-sm font-bold">
          <Database className="h-4 w-4" /> Data & Backup
        </h2>
        <div className="space-y-2">
          <Button variant="secondary" className="w-full justify-start" onClick={handleExportCSV}>
            <Download className="h-4 w-4" /> Ekspor transaksi (CSV)
          </Button>
          <Button variant="secondary" className="w-full justify-start" onClick={handleExportBackup}>
            <Download className="h-4 w-4" /> Backup semua data (JSON)
          </Button>
          <Button variant="secondary" className="w-full justify-start" onClick={() => csvRef.current?.click()}>
            <Upload className="h-4 w-4" /> Impor transaksi (CSV)
          </Button>
          <Button variant="destructive" className="w-full justify-start" onClick={() => restoreRef.current?.click()}>
            <Upload className="h-4 w-4" /> Pulihkan backup (JSON)
          </Button>
          <input
            ref={csvRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) setPendingCsv(f)
              e.target.value = ''
            }}
          />
          <input
            ref={restoreRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) setPendingRestore(f)
              e.target.value = ''
            }}
          />
          <p className="text-xs text-muted-foreground">
            PDF laporan: buka tab Laporan lalu tekan tombol cetak. CSV dikenali kolom tanggal, jenis
            (pengeluaran/pemasukan/transfer), jumlah, kategori, dompet, dompet tujuan, dan keterangan.
          </p>
        </div>
      </section>

      {/* Keluar */}
      <section className="mb-4">
        <Button variant="outline" className="w-full" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" /> Keluar dari akun
        </Button>
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Cashual v{APP_VERSION} \u00b7 Next.js + Supabase
      </p>

      {/* Konfirmasi impor CSV */}
      <Dialog
        open={!!pendingCsv}
        onClose={() => setPendingCsv(null)}
        title="Impor transaksi CSV?"
        side="center"
      >
        <p className="text-sm text-muted-foreground">
          File <span className="font-semibold text-foreground">{pendingCsv?.name}</span> akan dibaca.
          Dompet atau kategori yang belum ada dibuat otomatis. Lanjutkan?
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setPendingCsv(null)}>
            Batal
          </Button>
          <Button onClick={handleImportConfirm} disabled={busy}>
            {busy ? 'Mengimpor\u2026' : 'Impor sekarang'}
          </Button>
        </div>
      </Dialog>

      {/* Konfirmasi restore */}
      <Dialog
        open={!!pendingRestore}
        onClose={() => setPendingRestore(null)}
        title="Pulihkan backup?"
        side="center"
      >
        <p className="text-sm font-semibold text-destructive">
          Semua data saat ini akan DIHAPUS dan diganti isi file backup. Lanjutkan hanya jika kamu yakin.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setPendingRestore(null)}>
            Batal
          </Button>
          <Button variant="destructive" onClick={handleRestoreConfirm} disabled={busy}>
            {busy ? 'Memulihkan\u2026' : 'Ya, pulihkan'}
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
