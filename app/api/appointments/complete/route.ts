import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.user_metadata?.is_admin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { appointmentId } = await request.json()

    const { data: appt, error } = await supabase
      .from('appointments')
      .select('*, services(*), profiles:user_id(phone, sms_opt_in, first_name)')
      .eq('id', appointmentId)
      .single()

    if (error || !appt) return NextResponse.json({ error: 'Appointment not found' }, { status: 404 })
    if (appt.status !== 'confirmed') return NextResponse.json({ error: 'Appointment is not confirmed' }, { status: 400 })

    // Capture the remaining balance
    if (appt.stripe_payment_intent_id) {
      const pi = await stripe.paymentIntents.retrieve(appt.stripe_payment_intent_id)

      if (pi.status === 'requires_capture') {
        // Capture the full service price
        await stripe.paymentIntents.capture(appt.stripe_payment_intent_id, {
          amount_to_capture: appt.service_amount_cents,
        })
      } else if (pi.status === 'succeeded') {
        // Already captured, just update DB
      } else {
        // Need to create a new charge for the full amount
        await stripe.paymentIntents.create({
          amount: appt.service_amount_cents,
          currency: 'usd',
          customer: pi.customer as string | undefined,
          payment_method: pi.payment_method as string | undefined,
          confirm: true,
          off_session: true,
          metadata: { appointment_id: appointmentId, type: 'service_charge' },
        })
      }
    }

    await supabase.from('appointments').update({ status: 'completed' }).eq('id', appointmentId)

    // Send SMS confirmation of payment
    if (appt.profiles?.sms_opt_in && appt.profiles?.phone) {
      const amount = (appt.service_amount_cents / 100).toFixed(2)
      await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: appt.profiles.phone,
          message: `Hi ${appt.profiles.first_name}, thanks for visiting! Your appointment is complete and $${amount} has been charged. See you next time!`,
          appointmentId,
          userId: appt.user_id,
        }),
      })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[Appointments] complete error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
