import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'

function addMinutes(timeStr: string, mins: number): string {
  const [h, m] = timeStr.split(':').map(Number)
  const total = h * 60 + m + mins
  const nh = Math.floor(total / 60) % 24
  const nm = total % 60
  return `${nh.toString().padStart(2, '0')}:${nm.toString().padStart(2, '0')}`
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { serviceId, date, time } = await request.json()

    // Validate service
    const { data: service, error: serviceError } = await supabase
      .from('services').select('*').eq('id', serviceId).single()
    if (serviceError || !service) return NextResponse.json({ error: 'Service not found' }, { status: 404 })

    // Check slot is not already taken
    const endTime = addMinutes(time, service.duration_minutes)
    const { data: conflict } = await supabase
      .from('appointments')
      .select('id')
      .eq('appointment_date', date)
      .eq('status', 'confirmed')
      .or(`start_time.lt.${endTime},end_time.gt.${time}`)
      .limit(1)

    if (conflict && conflict.length > 0) {
      return NextResponse.json({ error: 'Time slot no longer available' }, { status: 409 })
    }

    // Create Stripe payment intent with manual capture
    const paymentIntent = await stripe.paymentIntents.create({
      amount: 100, // $1 hold
      currency: 'usd',
      capture_method: 'manual',
      metadata: {
        user_id: user.id,
        service_id: serviceId,
        appointment_date: date,
        service_name: service.name,
      },
    })

    // Create appointment in DB
    const { data: appointment, error: apptError } = await supabase
      .from('appointments')
      .insert({
        user_id: user.id,
        service_id: serviceId,
        appointment_date: date,
        start_time: time,
        end_time: endTime,
        status: 'confirmed',
        stripe_payment_intent_id: paymentIntent.id,
        hold_amount_cents: 100,
        service_amount_cents: service.price_cents,
      })
      .select()
      .single()

    if (apptError) {
      // Rollback PI
      await stripe.paymentIntents.cancel(paymentIntent.id)
      return NextResponse.json({ error: 'Failed to create appointment' }, { status: 500 })
    }

    return NextResponse.json({
      appointmentId: appointment.id,
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
    })
  } catch (err) {
    console.error('[Appointments] create error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
