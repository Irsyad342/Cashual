'use client'

import type { ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function PageHeader({
  title,
  back = true,
  right,
}: {
  title: string
  back?: boolean
  right?: ReactNode
}) {
  const router = useRouter()
  return (
    <header className="flex items-center gap-2 py-4">
      {back && (
        <Button variant="ghost" size="icon" aria-label="Kembali" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
      )}
      <h1 className="flex-1 font-display text-xl font-bold">{title}</h1>
      {right}
    </header>
  )
}
