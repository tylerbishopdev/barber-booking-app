import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import BookingWizard from '@/components/booking/booking-wizard'

export default async function BookPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login?redirect=/book')
  }

  const [{ data: services }, { data: rules }, { data: overrides }] = await Promise.all([
    supabase.from('services').select('*').eq('is_active', true).order('price_cents'),
    supabase.from('availability_rules').select('*').eq('is_active', true),
    supabase.from('availability_overrides').select('*').gte('date', new Date().toISOString().slice(0, 10)),
  ])

  return (
    <BookingWizard
      services={services ?? []}
      availabilityRules={rules ?? []}
      availabilityOverrides={overrides ?? []}
      userId={user.id}
    />
  )
}
