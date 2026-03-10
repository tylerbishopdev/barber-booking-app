import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createClient } from '@/lib/supabase/server'

export async function POST() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const paymentIntent = await stripe.paymentIntents.create({
      amount: 100, // $1.00 hold
      currency: 'usd',
      capture_method: 'manual',
      setup_future_usage: 'off_session',
      metadata: { user_id: user.id, type: 'appointment_hold' },
    })

    return NextResponse.json({ clientSecret: paymentIntent.client_secret })
  } catch (err: unknown) {
    console.error('[Stripe] setup-intent error:', err)
    return NextResponse.json({ error: 'Failed to create payment intent' }, { status: 500 })
  }
}
