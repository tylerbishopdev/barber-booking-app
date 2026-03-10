import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { formatCents, formatDate, formatTime } from '@/lib/types'
import { Scissors, Calendar, Clock, CreditCard, ArrowLeft, Download } from 'lucide-react'
import CancelAppointmentButton from '@/components/appointments/cancel-appointment-button'
import CalendarDownloadButton from '@/components/appointments/calendar-download-button'

const STATUS_STYLES: Record<string, string> = {
  confirmed: 'bg-primary/10 text-primary border-primary/20',
  completed: 'bg-green-500/10 text-green-400 border-green-500/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
}

export default async function AppointmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: appt, error } = await supabase
    .from('appointments')
    .select('*, services(*)')
    .eq('id', id)
    .single()

  if (error || !appt || appt.user_id !== user.id) notFound()

  const isAdmin = user.user_metadata?.is_admin === true

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/appointments" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back</span>
          </Link>
          <div className="flex items-center gap-2">
            <Scissors className="w-4 h-4 text-primary" />
            <span className="font-serif text-base text-foreground">The Barber Shop</span>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="p-6 border-b border-border">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="font-serif text-2xl text-foreground">{appt.services?.name}</h1>
                <p className="text-muted-foreground text-sm mt-1">Appointment #{appt.id.slice(0, 8).toUpperCase()}</p>
              </div>
              <span className={`text-xs font-medium px-3 py-1.5 rounded-full border capitalize ${STATUS_STYLES[appt.status] ?? STATUS_STYLES.confirmed}`}>
                {appt.status}
              </span>
            </div>
          </div>

          <div className="p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="w-5 h-5 text-primary flex-shrink-0" />
                <div>
                  <p className="text-muted-foreground text-xs">Date</p>
                  <p className="text-foreground font-medium">{formatDate(appt.appointment_date)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Clock className="w-5 h-5 text-primary flex-shrink-0" />
                <div>
                  <p className="text-muted-foreground text-xs">Time</p>
                  <p className="text-foreground font-medium">
                    {formatTime(appt.start_time.slice(0, 5))} – {formatTime(appt.end_time.slice(0, 5))}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <CreditCard className="w-5 h-5 text-primary flex-shrink-0" />
                <div>
                  <p className="text-muted-foreground text-xs">Payment</p>
                  <div className="flex items-center gap-2">
                    <p className="text-foreground font-medium">{formatCents(appt.service_amount_cents)}</p>
                    {appt.status === 'confirmed' && (
                      <span className="text-primary text-xs">(${(appt.hold_amount_cents / 100).toFixed(2)} hold placed)</span>
                    )}
                    {appt.status === 'completed' && (
                      <span className="text-green-400 text-xs">(Paid in full)</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {appt.status === 'confirmed' && (
              <div className="flex flex-col gap-3 pt-3 border-t border-border">
                <CalendarDownloadButton appointment={appt} service={appt.services} />
                <CancelAppointmentButton appointmentId={appt.id} />
              </div>
            )}

            {isAdmin && appt.status === 'confirmed' && (
              <div className="pt-3 border-t border-border">
                <p className="text-muted-foreground text-xs mb-2">Admin Actions</p>
                <Button asChild variant="outline" className="border-border text-foreground hover:bg-muted w-full">
                  <Link href={`/admin/appointments`}>Manage in Admin Panel</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
