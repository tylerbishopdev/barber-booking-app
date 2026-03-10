import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get('date')
  if (!date) return NextResponse.json({ bookedSlots: [] })

  const supabase = await createClient()
  const { data: appointments } = await supabase
    .from('appointments')
    .select('start_time, end_time')
    .eq('appointment_date', date)
    .eq('status', 'confirmed')

  const bookedSlots = (appointments ?? []).map(a => a.start_time.slice(0, 5))

  return NextResponse.json({ bookedSlots })
}
