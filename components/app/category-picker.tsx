'use client'

import { Plus } from 'lucide-react'
import { CatIcon } from '@/components/app/icon'
import { cn } from '@/lib/utils'
import type { Category } from '@/lib/types'

export function CategoryPicker({
  categories,
  kind,
  value,
  onChange,
  onAdd,
}: {
  categories: Category[]
  kind: 'expense' | 'income'
  value: string | null
  onChange: (id: string | null) => void
  onAdd: () => void
}) {
  const list = categories.filter((c) => c.kind === kind)

  return (
    <div className="grid grid-cols-4 gap-2">
      {list.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onChange(c.id)}
          className={cn(
            'flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 transition-all',
            value === c.id ? 'border-primary bg-primary/10' : 'border-border'
          )}
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-full"
            style={{ backgroundColor: `${c.color}22`, color: c.color }}
          >
            <CatIcon name={c.icon} className="h-5 w-5" />
          </span>
          <span className="w-full truncate text-center text-[11px] font-medium">{c.name}</span>
        </button>
      ))}
      <button
        type="button"
        onClick={onAdd}
        className="flex flex-col items-center gap-1.5 rounded-2xl border border-dashed border-border p-2.5 text-[11px] font-medium text-muted-foreground"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
          <Plus className="h-4 w-4" />
        </span>
        <span className="w-full truncate text-center">Baru</span>
      </button>
    </div>
  )
}
