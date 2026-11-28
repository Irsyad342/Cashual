'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Dialog({
  open,
  onClose,
  title,
  children,
  side = 'bottom',
  className,
}: {
  open: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  side?: 'bottom' | 'center'
  className?: string
}) {
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  React.useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  if (!mounted) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="overlay"
            className="fixed inset-0 z-50 bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {side === 'bottom' ? (
            <motion.div
              key="sheet"
              className={cn(
                'fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-lg rounded-t-3xl border border-border bg-card p-5 pb-8 shadow-2xl',
                className
              )}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />
              {title && (
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold">{title}</h3>
                  <button
                    onClick={onClose}
                    aria-label="Tutup"
                    className="rounded-full p-1.5 hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <div className="max-h-[75dvh] overflow-y-auto pr-0.5">{children}</div>
            </motion.div>
          ) : (
            <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                key="modal"
                className={cn(
                  'pointer-events-auto w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl',
                  className
                )}
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.18 }}
              >
                {title && (
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display text-base font-bold">{title}</h3>
                    <button
                      onClick={onClose}
                      aria-label="Tutup"
                      className="rounded-full p-1.5 hover:bg-muted"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
                {children}
              </motion.div>
            </div>
          )}
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}
