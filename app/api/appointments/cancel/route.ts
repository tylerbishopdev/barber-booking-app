import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { appointmentId } = await request.json()

    const { data: appt, error } = await supabase
      .from('appointments')
      .select('*, profiles:user_id(phone, sms_opt_in, first_name)')
      .eq('id', appointmentId)
      .single()

    if (error || !appt) return NextResponse.json({ error: 'Appointment not found' }, { status: 404 })

    // Check ownership (or admin)
    const isAdmin = user.user_metadata?.is_admin === true
    if (appt.user_id !== user.id && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Cancel payment intent (release hold)
    if (appt.stripe_payment_intent_id) {
      try {
        const pi = await stripe.paymentIntents.retrieve(appt.stripe_payment_intent_id)
        if (pi.status === 'requires_capture' || pi.status === 'requires_payment_method') {
          await stripe.paymentIntents.cancel(appt.stripe_payment_intent_id)
        }
      } catch (stripeErr) {
        console.error('[Cancel] Stripe error:', stripeErr)
      }
    }

    // Update appointment status
    await supabase.from('appointments').update({ status: 'cancelled' }).eq('id', appointmentId)

    // Send SMS notification if opted in
    if (appt.profiles?.sms_opt_in && appt.profiles?.phone) {
      await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: appt.profiles.phone,
          message: `Hi ${appt.profiles.first_name}, your appointment on ${appt.appointment_date} has been cancelled. Your $1 hold has been released. Book again at ${process.env.NEXT_PUBLIC_SITE_URL ?? 'our website'}.`,
          appointmentId,
          userId: appt.user_id,
        }),
      })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[Appointments] cancel error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
