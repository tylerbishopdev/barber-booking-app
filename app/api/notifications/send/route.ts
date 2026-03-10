import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendSMS } from '@/lib/twilio'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { phone, message, appointmentId, userId } = await request.json()
    if (!phone || !message) {
      return NextResponse.json({ error: 'phone and message are required' }, { status: 400 })
    }

    const result = await sendSMS(phone, message)

    // Log notification
    await supabase.from('notification_logs').insert({
      appointment_id: appointmentId ?? null,
      user_id: userId ?? user.id,
      message,
      phone,
      status: result.success ? 'sent' : 'failed',
    })

    return NextResponse.json({ success: result.success })
  } catch (err) {
    console.error('[Notifications] send error:', err)
    return NextResponse.json({ error: 'Failed to send notification' }, { status: 500 })
  }
}
