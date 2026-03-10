'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { type Service, type AvailabilityRule, type AvailabilityOverride, formatCents, formatTime, formatDate } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Scissors, ChevronLeft, ChevronRight, Clock, CreditCard, Check } from 'lucide-react'
import ServiceSelector from './service-selector'
import DateTimePicker from './date-time-picker'
import PaymentStep from './payment-step'

export type BookingState = {
  service: Service | null
  date: string | null
  time: string | null
  paymentIntentId: string | null
  appointmentId: string | null
}

const STEPS = ['Service', 'Date & Time', 'Payment'] as const

interface Props {
  services: Service[]
  availabilityRules: AvailabilityRule[]
  availabilityOverrides: AvailabilityOverride[]
  userId: string
}

export default function BookingWizard({ services, availabilityRules, availabilityOverrides, userId }: Props) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [booking, setBooking] = useState<BookingState>({
    service: null,
    date: null,
    time: null,
    paymentIntentId: null,
    appointmentId: null,
  })

  function updateBooking(updates: Partial<BookingState>) {
    setBooking(b => ({ ...b, ...updates }))
  }

  function canProceed() {
    if (step === 0) return !!booking.service
    if (step === 1) return !!booking.date && !!booking.time
    return false
  }

  const isConfirmed = !!booking.appointmentId

  if (isConfirmed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto mb-5">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <h1 className="font-serif text-3xl text-foreground mb-3">You&apos;re booked!</h1>
          <p className="text-muted-foreground mb-8 leading-relaxed">
            Your appointment for{' '}
            <span className="text-foreground font-medium">{booking.service?.name}</span>{' '}
            on{' '}
            <span className="text-foreground font-medium">{booking.date ? formatDate(booking.date) : ''}</span>{' '}
            at{' '}
            <span className="text-foreground font-medium">{booking.time ? formatTime(booking.time) : ''}</span>{' '}
            is confirmed. A $1 hold has been placed and the full amount will be charged after your visit.
          </p>
          <div className="flex flex-col gap-3">
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90 h-11">
              <Link href={`/appointments/${booking.appointmentId}`}>View Appointment</Link>
            </Button>
            <Button asChild variant="outline" className="border-border text-foreground hover:bg-muted h-11">
              <Link href="/appointments">All My Bookings</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <Scissors className="w-4 h-4 text-primary" />
            <span className="font-serif text-base text-foreground">The Barber Shop</span>
          </Link>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Step indicator */}
        <div className="flex items-center justify-center gap-0 mb-10">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center">
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                    i < step
                      ? 'bg-primary text-primary-foreground'
                      : i === step
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {i < step ? <Check className="w-4 h-4" /> : i + 1}
                </div>
                <span className={`text-xs font-medium ${i <= step ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`h-px w-16 mx-2 mb-4 transition-colors ${i < step ? 'bg-primary' : 'bg-border'}`} />
              )}
            </div>
          ))}
        </div>

        {/* Step content */}
        <div className="bg-card border border-border rounded-xl p-6 md:p-8">
          {step === 0 && (
            <ServiceSelector
              services={services}
              selected={booking.service}
              onSelect={s => updateBooking({ service: s })}
            />
          )}
          {step === 1 && booking.service && (
            <DateTimePicker
              service={booking.service}
              availabilityRules={availabilityRules}
              availabilityOverrides={availabilityOverrides}
              selectedDate={booking.date}
              selectedTime={booking.time}
              onSelect={(date, time) => updateBooking({ date, time })}
            />
          )}
          {step === 2 && booking.service && booking.date && booking.time && (
            <PaymentStep
              booking={booking}
              userId={userId}
              onSuccess={(appointmentId, paymentIntentId) =>
                updateBooking({ appointmentId, paymentIntentId })
              }
            />
          )}
        </div>

        {/* Navigation */}
        {step < 2 && (
          <div className="flex items-center justify-between mt-6">
            <Button
              variant="ghost"
              onClick={() => step > 0 ? setStep(s => s - 1) : router.push('/')}
              className="text-muted-foreground hover:text-foreground gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              {step === 0 ? 'Home' : 'Back'}
            </Button>

            {/* Summary pill */}
            {booking.service && (
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                {booking.service && <span className="text-foreground font-medium">{booking.service.name}</span>}
                {booking.date && booking.time && (
                  <>
                    <span>·</span>
                    <span>{booking.time ? formatTime(booking.time) : ''}</span>
                  </>
                )}
                <span className="text-primary font-bold">{formatCents(booking.service.price_cents)}</span>
              </div>
            )}

            <Button
              onClick={() => setStep(s => s + 1)}
              disabled={!canProceed()}
              className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1 disabled:opacity-40"
            >
              {step === 1 ? (
                <>
                  <CreditCard className="w-4 h-4" />
                  Payment
                </>
              ) : (
                <>
                  Next
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="flex items-center mt-6">
            <Button
              variant="ghost"
              onClick={() => setStep(1)}
              className="text-muted-foreground hover:text-foreground gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              Change time
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
