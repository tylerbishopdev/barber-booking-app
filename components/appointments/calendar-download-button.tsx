'use client'

import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'
import { type Appointment, type Service, formatTime } from '@/lib/types'

interface Props { appointment: Appointment; service: Service | null | undefined }

function pad(n: number) { return String(n).padStart(2, '0') }

function toICSDate(dateStr: string, timeStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const [hour, minute] = timeStr.split(':').map(Number)
  return `${year}${pad(month)}${pad(day)}T${pad(hour)}${pad(minute)}00`
}

export default function CalendarDownloadButton({ appointment, service }: Props) {
  function downloadICS() {
    const startTime = appointment.start_time.slice(0, 5)
    const endTime = appointment.end_time.slice(0, 5)
    const dtStart = toICSDate(appointment.appointment_date, startTime)
    const dtEnd = toICSDate(appointment.appointment_date, endTime)
    const uid = `${appointment.id}@thebarbershop`
    const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//The Barber Shop//Booking//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${now}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${service?.name ?? 'Barber Appointment'} @ The Barber Shop`,
      `DESCRIPTION:Your appointment for ${service?.name ?? 'a service'}. Amount: $${((appointment.service_amount_cents) / 100).toFixed(2)}.`,
      'LOCATION:The Barber Shop',
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `barbershop-appointment-${appointment.appointment_date}.ics`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Button
      variant="outline"
      onClick={downloadICS}
      className="border-border text-foreground hover:bg-muted gap-2 w-full"
    >
      <Download className="w-4 h-4" />
      Add to Calendar (.ics)
    </Button>
  )
}
