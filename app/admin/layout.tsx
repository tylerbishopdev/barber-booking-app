import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AdminNav from '@/components/admin/admin-nav'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user || user.user_metadata?.is_admin !== true) {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <AdminNav />
      <main className="flex-1 min-w-0 p-4 md:p-8">{children}</main>
    </div>
  )
}
