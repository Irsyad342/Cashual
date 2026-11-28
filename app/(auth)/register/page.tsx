'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Loader2, MailCheck } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

export default function RegisterPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [needConfirm, setNeedConfirm] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.')
      return
    }
    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })
      if (error) {
        setError(error.message)
        return
      }
      if (data.session) {
        // Konfirmasi email nonaktif di proyek Supabase → langsung masuk.
        router.push('/dashboard')
        router.refresh()
        return
      }
      setNeedConfirm(true)
    } finally {
      setLoading(false)
    }
  }

  if (needConfirm) {
    return (
      <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/15">
          <MailCheck className="h-7 w-7 text-primary" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold">Cek emailmu</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Kami mengirim tautan konfirmasi ke{' '}
          <span className="font-semibold text-foreground">{email}</span>. Klik tautan tersebut untuk
          mengaktifkan akun, lalu masuk.
        </p>
        <Link href="/login" className={cn(buttonVariants({ variant: 'secondary' }), 'mt-5 w-full')}>
          Ke halaman masuk
        </Link>
      </div>
    )
  }

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
      <h1 className="font-display text-xl font-bold">Buat akun</h1>
      <p className="mt-1 text-sm text-muted-foreground">Mulai catat keuanganmu gratis dalam satu menit.</p>

      {error && (
        <p className="mt-4 rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="fullName" className="text-sm font-medium">Nama lengkap</label>
          <Input
            id="fullName"
            autoComplete="name"
            required
            placeholder="Nama kamu"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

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

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium">Kata sandi</label>
          <div className="relative">
            <Input
              id="password"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={6}
              placeholder="Minimal 6 karakter"
              className="pr-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />}
          {loading ? 'Membuat akun\u2026' : 'Daftar'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Sudah punya akun?{' '}
        <Link href="/login" className="font-semibold text-foreground hover:underline">
          Masuk
        </Link>
      </p>
    </div>
  )
}
