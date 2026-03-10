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

    const { appointmentId, amountCents } = await request.json()

    const { data: appt } = await supabase
      .from('appointments')
      .select('stripe_payment_intent_id, service_amount_cents')
      .eq('id', appointmentId)
      .single()

    if (!appt?.stripe_payment_intent_id) {
      return NextResponse.json({ error: 'No payment found' }, { status: 400 })
    }

    const pi = await stripe.paymentIntents.retrieve(appt.stripe_payment_intent_id)
    if (!pi.latest_charge) {
      return NextResponse.json({ error: 'No charge to refund' }, { status: 400 })
    }

    const refund = await stripe.refunds.create({
      charge: pi.latest_charge as string,
      amount: amountCents ?? undefined,
    })

    return NextResponse.json({ success: true, refundId: refund.id, amount: refund.amount })
  } catch (err) {
    console.error('[Stripe] refund error:', err)
    return NextResponse.json({ error: 'Refund failed' }, { status: 500 })
  }
}
