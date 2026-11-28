'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      })
      if (error) {
        setError(error.message)
        return
      }
      setSent(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
      {sent ? (
        <>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/15">
            <MailCheck className="h-7 w-7 text-primary" />
          </div>
          <h1 className="mt-4 text-center font-display text-xl font-bold">Tautan dikirim</h1>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Buka email dari kami di{' '}
            <span className="font-semibold text-foreground">{email}</span> dan klik tautan untuk
            mengatur kata sandi baru.
          </p>
        </>
      ) : (
        <>
          <h1 className="font-display text-xl font-bold">Lupa kata sandi</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Masukkan emailmu dan kami kirim tautan untuk mengatur ulang kata sandi.
          </p>
          {error && (
            <p className="mt-4 rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium">Email</label>
              <Input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="animate-spin" />}
              {loading ? 'Mengirim\u2026' : 'Kirim tautan reset'}
            </Button>
          </form>
        </>
      )}

      <Link
        href="/login"
        className="mt-5 flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke masuk
      </Link>
    </div>
  )
}
