import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { formatCents, formatDate, formatTime } from '@/lib/types'
import { Scissors, Calendar, Clock, ChevronRight, Plus } from 'lucide-react'

const STATUS_STYLES: Record<string, string> = {
  confirmed: 'bg-primary/10 text-primary border-primary/20',
  completed: 'bg-green-500/10 text-green-400 border-green-500/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
}

export default async function AppointmentsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: appointments } = await supabase
    .from('appointments')
    .select('*, services(*)')
    .eq('user_id', user.id)
    .order('appointment_date', { ascending: false })
    .order('start_time', { ascending: false })

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Scissors className="w-4 h-4 text-primary" />
            <span className="font-serif text-base text-foreground">The Barber Shop</span>
          </Link>
          <Button asChild size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1">
            <Link href="/book">
              <Plus className="w-3.5 h-3.5" />
              Book
            </Link>
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-serif text-3xl text-foreground mb-6">My Appointments</h1>

        {!appointments?.length ? (
          <div className="text-center py-16 border border-dashed border-border rounded-xl">
            <Scissors className="w-10 h-10 text-muted-foreground/40 mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">No appointments yet</p>
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/book">Book your first appointment</Link>
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {appointments.map(appt => (
              <Link
                key={appt.id}
                href={`/appointments/${appt.id}`}
                className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-foreground font-semibold">{appt.services?.name}</p>
                    <div className="flex items-center gap-1.5 text-muted-foreground text-sm mt-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(appt.appointment_date)}
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground text-sm mt-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatTime(appt.start_time.slice(0, 5))}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full border capitalize ${STATUS_STYLES[appt.status] ?? STATUS_STYLES.confirmed}`}>
                      {appt.status}
                    </span>
                    <span className="text-foreground font-bold">{formatCents(appt.service_amount_cents)}</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
