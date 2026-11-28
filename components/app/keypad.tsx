'use client'

import { Delete } from 'lucide-react'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del']

export function Keypad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  function press(k: string) {
    if (k === 'del') return onChange(value.slice(0, -1))
    if (k === '000') {
      if (!value) return
      return onChange((value + '000').slice(0, 12))
    }
    if (value.length >= 12) return
    if (k === '0' && !value) return
    onChange(value + k)
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => press(k)}
          aria-label={k === 'del' ? 'Hapus digit terakhir' : k}
          className="flex h-14 items-center justify-center rounded-2xl border border-border bg-card text-xl font-semibold transition-all active:scale-95 active:bg-muted"
        >
          {k === 'del' ? <Delete className="h-5 w-5" /> : k}
        </button>
      ))}
    </div>
  )
}
