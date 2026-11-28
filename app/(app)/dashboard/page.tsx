'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  Info,
  Lightbulb,
  PiggyBank,
  Plus,
  ReceiptText,
  Repeat,
  Target,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import { CatIcon } from '@/components/app/icon'
import { CountUp } from '@/components/app/count-up'
import { TxItem } from '@/components/app/tx-item'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useBills,
  useBudgets,
  useCategories,
  useProfile,
  useTransactions,
  useWallets,
} from '@/hooks/use-cashual'
import { walletTypeIcon, walletTypeLabel } from '@/lib/constants'
import { buildInsights } from '@/lib/insights'
import { processDueRecurring } from '@/lib/recurring'
import {
  currentMonthKey,
  daysInMonth,
  daysUntil,
  formatDateID,
  formatIDR,
  initialName,
  todayISO,
} from '@/lib/utils'

const INSIGHT_ICON: Record<'info' | 'warn' | 'trend', LucideIcon> = {
  info: Lightbulb,
  warn: AlertTriangle,
  trend: TrendingUp,
}

function EmptyHint({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-6 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      <Link href={href} className="mt-2 inline-block text-sm font-semibold text-foreground hover:underline">
        {cta}
      </Link>
    </div>
  )
}

export default function DashboardPage() {
  const router = useRouter()
  const { profile } = useProfile()
  const { wallets, balances, loading: wLoading } = useWallets()
  const { transactions, loading: tLoading, refetch: refetchTx } = useTransactions(currentMonthKey())
  const { budgets } = useBudgets()
  const { categories } = useCategories()
  const { bills } = useBills()

  const [greeting, setGreeting] = useState('Halo')
  useEffect(() => {
    const h = new Date().getHours()
    setGreeting(h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam')
  }, [])

  useEffect(() => {
    processDueRecurring().then(() => refetchTx())
  }, [refetchTx])

  const month = currentMonthKey()
  const income = useMemo(
    () => transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    [transactions]
  )
  const expense = useMemo(
    () => transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [transactions]
  )
  const totalBalance = useMemo(() => Object.values(balances).reduce((s, b) => s + b, 0), [balances])
  const insights = useMemo(
    () =>
      buildInsights(
        transactions,
        categories,
        budgets,
        daysInMonth(month),
        Number(todayISO().slice(8, 10))
      ),
    [transactions, categories, budgets, month]
  )
  const upcoming = useMemo(() => {
    return bills
      .filter((b) => !b.is_paid && daysUntil(b.due_date) <= Math.max(7, b.notify_days_before))
      .slice(0, 3)
  }, [bills])

  const activeWallets = wallets.filter((w) => !w.is_archived)
  const masked = profile?.hide_balances ?? false
  const firstName = (profile?.full_name || '').split(' ')[0] || 'Sahabat'

  return (
    <div className="space-y-5 py-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{greeting},</p>
          <h1 className="font-display text-lg font-bold">{firstName}</h1>
        </div>
        <Link
          href="/settings"
          aria-label="Pengaturan profil"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-display text-sm font-extrabold text-primary-foreground"
        >
          {initialName(profile?.full_name)}
        </Link>
      </div>

      {/* Total balance */}
      <section className="rounded-3xl bg-foreground p-5 text-background">
        <p className="text-xs font-medium uppercase tracking-wide opacity-70">Total Saldo</p>
        <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
          {masked ? (
            'Rp \u2022\u2022\u2022\u2022\u2022\u2022'
          ) : wLoading ? (
            <Skeleton className="h-9 w-44 bg-background/20" />
          ) : (
            <CountUp value={totalBalance} format={formatIDR} />
          )}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-background/10 px-3.5 py-2.5">
            <p className="flex items-center gap-1.5 text-xs opacity-80">
              <ArrowDownLeft className="h-3.5 w-3.5 text-success" /> Masuk bulan ini
            </p>
            <p className="mt-0.5 text-sm font-bold tabular-nums">
              {tLoading ? '\u2014' : formatIDR(income)}
            </p>
          </div>
          <div className="rounded-2xl bg-background/10 px-3.5 py-2.5">
            <p className="flex items-center gap-1.5 text-xs opacity-80">
              <ArrowUpRight className="h-3.5 w-3.5 text-destructive" /> Keluar bulan ini
            </p>
            <p className="mt-0.5 text-sm font-bold tabular-nums">
              {tLoading ? '\u2014' : formatIDR(expense)}
            </p>
          </div>
        </div>
      </section>

      {/* Wallet carousel */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold">Dompet</h2>
          <Link
            href="/wallets"
            className="flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Kelola <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {wLoading ? (
          <div className="flex gap-3">
            <Skeleton className="h-28 w-44" />
            <Skeleton className="h-28 w-44" />
          </div>
        ) : activeWallets.length === 0 ? (
          <EmptyHint text="Belum ada dompet. Tambahkan dompet pertamamu." href="/wallets" cta="Tambah dompet" />
        ) : (
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
            {activeWallets.map((w) => (
              <Link
                key={w.id}
                href="/wallets"
                className="w-44 shrink-0 snap-start rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full"
                    style={{ backgroundColor: `${w.color}22`, color: w.color }}
                  >
                    <CatIcon name={walletTypeIcon(w.type)} className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">{walletTypeLabel(w.type)}</span>
                </div>
                <p className="mt-3 font-display text-lg font-bold tabular-nums">
                  {masked ? 'Rp \u2022\u2022\u2022' : formatIDR(balances[w.id] ?? 0)}
                </p>
                <p className="truncate text-xs text-muted-foreground">{w.name}</p>
              </Link>
            ))}
            <Link
              href="/wallets"
              className="flex w-28 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-border text-muted-foreground"
            >
              <Plus className="h-5 w-5" />
              <span className="text-xs font-medium">Dompet</span>
            </Link>
          </div>
        )}
      </section>

      {/* Quick actions */}
      <section className="grid grid-cols-3 gap-2">
        {[
          { href: '/add?type=expense', label: 'Pengeluaran', icon: ArrowUpRight, color: 'text-destructive' },
          { href: '/add?type=income', label: 'Pemasukan', icon: ArrowDownLeft, color: 'text-success' },
          { href: '/add?type=transfer', label: 'Transfer', icon: ArrowLeftRight, color: 'text-foreground' },
        ].map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card py-3.5 transition-transform active:scale-95"
          >
            <a.icon className={`h-5 w-5 ${a.color}`} />
            <span className="text-xs font-semibold">{a.label}</span>
          </Link>
        ))}
      </section>

      {/* Services */}
      <section className="grid grid-cols-4 gap-2">
        {[
          { href: '/budgets', label: 'Anggaran', icon: Target },
          { href: '/goals', label: 'Target', icon: PiggyBank },
          { href: '/bills', label: 'Tagihan', icon: ReceiptText },
          { href: '/recurring', label: 'Rutin', icon: Repeat },
        ].map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-muted/60 py-3 transition-transform active:scale-95"
          >
            <s.icon className="h-5 w-5" />
            <span className="text-[11px] font-medium">{s.label}</span>
          </Link>
        ))}
      </section>

      {/* Upcoming bills */}
      {upcoming.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-display text-sm font-bold">
              <CalendarClock className="h-4 w-4" /> Tagihan terdekat
            </h2>
            <Link href="/bills" className="text-xs font-semibold text-muted-foreground hover:text-foreground">
              Semua
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {upcoming.map((b) => {
              const d = daysUntil(b.due_date)
              return (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{b.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateID(b.due_date, 'long')}
                      {d < 0 ? ' \u00b7 terlewat' : d === 0 ? ' \u00b7 hari ini' : ` \u00b7 ${d} hari lagi`}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold tabular-nums">
                    {b.amount ? formatIDR(b.amount) : ''}
                  </p>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Insights */}
      {insights.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="mb-2 font-display text-sm font-bold">Wawasan bulan ini</h2>
          <ul className="space-y-2">
            {insights.map((i, idx) => {
              const Icon = INSIGHT_ICON[i.kind]
              return (
                <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Icon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      i.kind === 'warn' ? 'text-destructive' : 'text-success'
                    }`}
                  />
                  <span>{i.text}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* Recent transactions */}
      <section>
        <div className="mb-1 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold">Transaksi terakhir</h2>
          <Link
            href="/transactions"
            className="flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Lihat semua <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {tLoading ? (
          <div className="space-y-1">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : transactions.length === 0 ? (
          <EmptyHint
            text="Belum ada transaksi bulan ini."
            href="/add"
            cta="Catat transaksi pertama"
          />
        ) : (
          <div className="divide-y divide-border">
            {transactions.slice(0, 8).map((t) => (
              <TxItem key={t.id} tx={t} onClick={() => router.push('/transactions')} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
