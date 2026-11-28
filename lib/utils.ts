import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatIDR(n: number, opts?: { signed?: boolean }) {
  const v = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.abs(n))
  if (opts?.signed) return `${n < 0 ? '\u2212' : '+'}${v}`
  return n < 0 ? `\u2212${v}` : v
}

export function formatCompact(n: number) {
  return new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n)
}

export function formatGrouped(n: number) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(n)
}

export function parseAmount(s: string) {
  const digits = s.replace(/[^\d]/g, '')
  return digits ? parseInt(digits, 10) : 0
}

export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function todayISO() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() + n)
  return ymd(d)
}

export function formatDateID(iso: string, style: 'short' | 'long' | 'full' = 'short') {
  const d = new Date(`${iso}T00:00:00`)
  if (style === 'full') return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  if (style === 'long') return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

export function currentMonthKey() {
  return todayISO().slice(0, 7)
}

export function monthLabel(key: string) {
  const d = new Date(`${key}-01T00:00:00`)
  return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
}

export function addMonths(key: string, delta: number) {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function monthRange(key: string) {
  const [y, m] = key.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return { from: `${key}-01`, to: `${key}-${String(last).padStart(2, '0')}` }
}

export function daysInMonth(key: string) {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

export function daysUntil(iso: string) {
  const a = new Date(`${todayISO()}T00:00:00`).getTime()
  const b = new Date(`${iso}T00:00:00`).getTime()
  return Math.round((b - a) / 86400000)
}

export function initialName(name: string | null | undefined) {
  const s = (name ?? '').trim()
  if (!s) return 'C'
  const ini = s
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
  return ini || 'C'
}
