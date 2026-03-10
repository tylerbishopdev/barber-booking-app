'use client'

import { useState, useEffect, useCallback } from 'react'
import { type Service, type AvailabilityRule, type AvailabilityOverride, formatTime } from '@/lib/types'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  service: Service
  availabilityRules: AvailabilityRule[]
  availabilityOverrides: AvailabilityOverride[]
  selectedDate: string | null
  selectedTime: string | null
  onSelect: (date: string, time: string) => void
}

function addMinutes(timeStr: string, mins: number): string {
  const [h, m] = timeStr.split(':').map(Number)
  const total = h * 60 + m + mins
  const nh = Math.floor(total / 60) % 24
  const nm = total % 60
  return `${nh.toString().padStart(2, '0')}:${nm.toString().padStart(2, '0')}`
}

function generateSlots(startTime: string, endTime: string, durationMins: number): string[] {
  const slots: string[] = []
  let current = startTime
  while (current < endTime) {
    const slotEnd = addMinutes(current, durationMins)
    if (slotEnd <= endTime) slots.push(current)
    current = addMinutes(current, 30)
  }
  return slots
}

export default function DateTimePicker({ service, availabilityRules, availabilityOverrides, selectedDate, selectedTime, onSelect }: Props) {
  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [bookedSlots, setBookedSlots] = useState<string[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)

  const overrideMap = new Map(availabilityOverrides.map(o => [o.date, o]))

  function isDateAvailable(dateStr: string): boolean {
    const date = new Date(dateStr + 'T12:00:00')
    const dow = date.getDay()
    if (overrideMap.has(dateStr)) {
      return overrideMap.get(dateStr)!.is_available
    }
    return availabilityRules.some(r => r.day_of_week === dow && r.is_active)
  }

  const fetchBookedSlots = useCallback(async (date: string) => {
    setLoadingSlots(true)
    try {
      const res = await fetch(`/api/availability?date=${date}`)
      const data = await res.json()
      setBookedSlots(data.bookedSlots ?? [])
    } finally {
      setLoadingSlots(false)
    }
  }, [])

  useEffect(() => {
    if (selectedDate) fetchBookedSlots(selectedDate)
  }, [selectedDate, fetchBookedSlots])

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const firstDow = new Date(viewYear, viewMonth, 1).getDay()
  const todayStr = today.toISOString().slice(0, 10)

  function handleDayClick(day: number) {
    const m = String(viewMonth + 1).padStart(2, '0')
    const d = String(day).padStart(2, '0')
    const dateStr = `${viewYear}-${m}-${d}`
    if (dateStr < todayStr) return
    if (!isDateAvailable(dateStr)) return
    onSelect(dateStr, '')
  }

  function getSlotsForDate(dateStr: string): string[] {
    const date = new Date(dateStr + 'T12:00:00')
    const dow = date.getDay()
    const override = overrideMap.get(dateStr)
    if (override) {
      if (!override.is_available) return []
      if (override.custom_start && override.custom_end) {
        return generateSlots(override.custom_start, override.custom_end, service.duration_minutes)
      }
    }
    const rule = availabilityRules.find(r => r.day_of_week === dow && r.is_active)
    if (!rule) return []
    return generateSlots(rule.start_time, rule.end_time, service.duration_minutes)
  }

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  const slots = selectedDate ? getSlotsForDate(selectedDate) : []
  const availableSlots = slots.filter(s => !bookedSlots.includes(s))

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-serif text-2xl text-foreground">Choose Date & Time</h2>
        <p className="text-muted-foreground text-sm mt-1">Select an available slot for your {service.name}</p>
      </div>

      {/* Calendar */}
      <div className="bg-muted/20 rounded-xl border border-border p-4">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => {
              if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
              else setViewMonth(m => m - 1)
            }}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-foreground font-semibold">{monthNames[viewMonth]} {viewYear}</span>
          <button
            onClick={() => {
              if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
              else setViewMonth(m => m + 1)
            }}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center mb-2">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
            <div key={d} className="text-muted-foreground text-xs font-medium py-1">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDow }).map((_, i) => <div key={`e-${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
            const m = String(viewMonth + 1).padStart(2, '0')
            const d = String(day).padStart(2, '0')
            const dateStr = `${viewYear}-${m}-${d}`
            const isPast = dateStr < todayStr
            const isAvail = !isPast && isDateAvailable(dateStr)
            const isSelected = selectedDate === dateStr
            return (
              <button
                key={day}
                onClick={() => handleDayClick(day)}
                disabled={!isAvail}
                className={cn(
                  'h-9 w-full rounded-lg text-sm font-medium transition-colors',
                  isSelected
                    ? 'bg-primary text-primary-foreground'
                    : isAvail
                    ? 'text-foreground hover:bg-primary/10 hover:text-primary cursor-pointer'
                    : 'text-muted-foreground/40 cursor-not-allowed'
                )}
              >
                {day}
              </button>
            )
          })}
        </div>
      </div>

      {/* Time slots */}
      {selectedDate && (
        <div>
          <p className="text-foreground font-medium text-sm mb-3">
            Available times on {new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          {loadingSlots ? (
            <div className="text-center text-muted-foreground text-sm py-6">Loading availability...</div>
          ) : availableSlots.length === 0 ? (
            <div className="text-center text-muted-foreground text-sm py-6 border border-border rounded-lg">
              No available slots on this day. Please choose another date.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {availableSlots.map(slot => (
                <button
                  key={slot}
                  onClick={() => onSelect(selectedDate, slot)}
                  className={cn(
                    'rounded-lg border py-2.5 text-sm font-medium transition-all',
                    selectedTime === slot
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border text-foreground hover:border-primary hover:text-primary bg-muted/20'
                  )}
                >
                  {formatTime(slot)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
