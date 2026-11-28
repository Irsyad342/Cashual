import { redirect } from 'next/navigation'
import { BottomNav } from '@/components/app/bottom-nav'
import { createClient } from '@/lib/supabase/server'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return (
    <div className="min-h-dvh pb-28">
      <main className="mx-auto w-full max-w-lg px-4">{children}</main>
      <BottomNav />
    </div>
  )
}
