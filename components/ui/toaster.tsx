'use client'

import * as React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { ToastType } from '@/lib/toast'

type Item = { id: number; message: string; type: ToastType }

export function Toaster() {
  const [items, setItems] = React.useState<Item[]>([])

  React.useEffect(() => {
    function onToast(e: Event) {
      const detail = (e as CustomEvent<Item>).detail
      setItems((prev) => [...prev, detail])
      window.setTimeout(() => {
        setItems((prev) => prev.filter((i) => i.id !== detail.id))
      }, 3000)
    }
    window.addEventListener('cashual-toast', onToast)
    return () => window.removeEventListener('cashual-toast', onToast)
  }, [])

  const styleFor = (t: ToastType) =>
    t === 'success'
      ? 'bg-success text-white'
      : t === 'error'
        ? 'bg-destructive text-white'
        : 'bg-foreground text-background'

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 top-3 z-[70] flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {items.map((i) => (
          <motion.div
            key={i.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className={`pointer-events-auto max-w-md rounded-2xl px-4 py-2.5 text-sm font-medium shadow-lg ${styleFor(i.type)}`}
          >
            {i.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
