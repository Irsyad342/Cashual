import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary font-display text-2xl font-extrabold text-primary-foreground">
          C
        </span>
        <span className="font-display text-2xl font-extrabold tracking-tight">Cashual</span>
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  )
}
