'use client'

import { useEffect, useRef, useState } from 'react'

export function CountUp({
  value,
  format,
  duration = 900,
}: {
  value: number
  format?: (n: number) => string
  duration?: number
}) {
  const fmt = format ?? ((n: number) => String(Math.round(n)))
  const [display, setDisplay] = useState(0)
  const prev = useRef(0)

  useEffect(() => {
    const from = prev.current
    const to = value
    prev.current = value
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || from === to) {
      setDisplay(to)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setDisplay(from + (to - from) * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])

  return <span suppressHydrationWarning>{fmt(display)}</span>
}
