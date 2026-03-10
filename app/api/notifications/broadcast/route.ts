import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendSMS } from '@/lib/twilio'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.user_metadata?.is_admin !== true) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { message, targetUserId } = await request.json()

    let profiles: { id: string; phone: string | null; first_name: string | null }[] = []

    if (targetUserId) {
      const { data } = await supabase
        .from('profiles')
        .select('id, phone, first_name')
        .eq('id', targetUserId)
        .eq('sms_opt_in', true)
      profiles = data ?? []
    } else {
      // Broadcast to all opted-in users
      const { data } = await supabase
        .from('profiles')
        .select('id, phone, first_name')
        .eq('sms_opt_in', true)
        .not('phone', 'is', null)
      profiles = data ?? []
    }

    let sent = 0
    let failed = 0

    for (const profile of profiles) {
      if (!profile.phone) continue
      const result = await sendSMS(profile.phone, message)
      if (result.success) sent++
      else failed++

      await supabase.from('notification_logs').insert({
        user_id: profile.id,
        message,
        phone: profile.phone,
        status: result.success ? 'sent' : 'failed',
      })
    }

    return NextResponse.json({ success: true, sent, failed })
  } catch (err) {
    console.error('[Notifications] broadcast error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
