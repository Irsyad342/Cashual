import type { WalletType } from './types'

export const APP_VERSION = '1.0.0'
export const CURRENCY = 'IDR'
export const TIMEZONE = 'Asia/Jakarta'

export const WALLET_TYPES: { value: WalletType; label: string; icon: string }[] = [
  { value: 'cash', label: 'Tunai', icon: 'banknote' },
  { value: 'bank', label: 'Bank', icon: 'landmark' },
  { value: 'e_wallet', label: 'E-Wallet', icon: 'smartphone' },
  { value: 'credit_card', label: 'Kartu Kredit', icon: 'credit-card' },
  { value: 'savings', label: 'Tabungan', icon: 'piggy-bank' },
  { value: 'investment', label: 'Investasi', icon: 'trending-up' },
  { value: 'other', label: 'Lainnya', icon: 'wallet' },
]

export function walletTypeLabel(t: string) {
  return WALLET_TYPES.find((w) => w.value === t)?.label ?? t
}

export function walletTypeIcon(t: string) {
  return WALLET_TYPES.find((w) => w.value === t)?.icon ?? 'wallet'
}

export const COLOR_PALETTE = [
  '#C6FF00', '#25A56A', '#EF5350', '#FF8A4C', '#FFD54C',
  '#4CA6FF', '#7C9EFF', '#B56CFF', '#FF6CB5', '#34D1BF',
]

export const ICON_CHOICES = [
  'target', 'star', 'gift', 'plane', 'house', 'car', 'heart-pulse',
  'laptop', 'shopping-bag', 'piggy-bank', 'trending-up', 'wallet',
]

export const FREQUENCY_LABEL: Record<string, string> = {
  daily: 'Harian',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
}

export const REPEAT_LABEL: Record<string, string> = {
  once: 'Sekali',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
}
