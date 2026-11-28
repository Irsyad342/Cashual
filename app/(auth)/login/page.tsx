'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { toast } from '@/lib/toast'

function translateAuthError(message: string): string {
  const map: Array<[RegExp, string]> = [
    [/invalid login credentials/i, 'Email atau kata sandi salah.'],
    [/email not confirmed/i, 'Email belum dikonfirmasi. Cek kotak masukmu.'],
    [/too many requests/i, 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.'],
    [/user not found/i, 'Akun tidak ditemukan.'],
  ]
  for (const [re, msg] of map) if (re.test(message)) return msg
  return message
}

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) {
        setError(translateAuthError(error.message))
        return
      }
      toast('Berhasil masuk. Selamat datang kembali!', 'success')
      router.push('/dashboard')
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
      <h1 className="font-display text-xl font-bold">Masuk</h1>
      <p className="mt-1 text-sm text-muted-foreground">Kelola keuanganmu dengan ringan dan santai.</p>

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

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium">Kata sandi</label>
          <div className="relative">
            <Input
              id="password"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              required
              placeholder="Kata sandimu"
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
          {loading ? 'Memproses\u2026' : 'Masuk'}
        </Button>
      </form>

      <div className="mt-5 space-y-2 text-center text-sm">
        <Link href="/forgot-password" className="block text-muted-foreground hover:text-foreground">
          Lupa kata sandi?
        </Link>
        <p className="text-muted-foreground">
          Belum punya akun?{' '}
          <Link href="/register" className="font-semibold text-foreground hover:underline">
            Daftar
          </Link>
        </p>
      </div>
    </div>
  )
}
