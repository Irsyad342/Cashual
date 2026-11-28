'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, MotionConfig } from 'framer-motion'
import {
  ArrowLeftRight,
  BarChart3,
  Home,
  Plus,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  center?: boolean
}

const items: NavItem[] = [
  { href: '/dashboard', label: 'Beranda', icon: Home },
  { href: '/transactions', label: 'Transaksi', icon: ArrowLeftRight },
  { href: '/add', label: 'Tambah', icon: Plus, center: true },
  { href: '/reports', label: 'Laporan', icon: BarChart3 },
  { href: '/settings', label: 'Profil', icon: UserRound },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <MotionConfig reducedMotion="user">
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-40 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2"
        aria-label="Navigasi utama"
      >
        <div className="mx-auto flex max-w-lg items-center justify-around rounded-[2rem] border border-border bg-card/90 px-2 py-2 shadow-xl shadow-black/10 backdrop-blur-md">
          {items.map((item) => {
            const active = !item.center && pathname.startsWith(item.href)
            if (item.center) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label="Tambah transaksi"
                  className="-mt-8 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/40 ring-4 ring-background transition-transform active:scale-90"
                >
                  <item.icon className="h-6 w-6" strokeWidth={2.5} />
                </Link>
              )
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative flex min-w-16 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[11px] font-medium',
                  active ? 'text-foreground' : 'text-muted-foreground'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-2xl bg-primary/15"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <item.icon className="relative z-10 h-5 w-5" strokeWidth={active ? 2.5 : 2} />
                <span className="relative z-10">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </MotionConfig>
  )
}
