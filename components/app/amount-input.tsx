'use client'

import * as React from 'react'
import { Input } from '@/components/ui/input'
import { cn, formatGrouped, parseAmount } from '@/lib/utils'

export function AmountInput({
  value,
  onChange,
  placeholder = '0',
  className,
}: {
  value: number
  onChange: (v: number) => void
  placeholder?: string
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        Rp
      </span>
      <Input
        inputMode="numeric"
        className="pl-10 text-right font-semibold"
        placeholder={placeholder}
        value={value ? formatGrouped(value) : ''}
        onChange={(e) => onChange(parseAmount(e.target.value))}
      />
    </div>
  )
}
