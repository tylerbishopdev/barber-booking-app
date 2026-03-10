'use client'

import { useState, useEffect, useCallback } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { type BookingState, formatCents, formatDate, formatTime } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { CreditCard, Calendar, Clock, Scissors } from 'lucide-react'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

const STRIPE_APPEARANCE = {
  theme: 'night' as const,
  variables: {
    colorPrimary: '#c9a84c',
    colorBackground: '#1a1a1a',
    colorText: '#f5f0e8',
    colorDanger: '#dc2626',
    fontFamily: 'Inter, sans-serif',
    borderRadius: '8px',
    colorInputBackground: '#2a2a2a',
    colorInputBorder: '#2e2e2e',
    colorInputText: '#f5f0e8',
    colorInputPlaceholder: '#8a8a8a',
  },
}

interface Props {
  booking: BookingState
  userId: string
  onSuccess: (appointmentId: string, paymentIntentId: string) => void
}

function CheckoutForm({ booking, userId, onSuccess }: Props) {
  const stripe = useStripe()
  const elements = useElements()
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!stripe || !elements || !booking.service || !booking.date || !booking.time) return
    setProcessing(true)
    setError('')

    const { error: submitError } = await elements.submit()
    if (submitError) {
      setError(submitError.message ?? 'Payment failed')
      setProcessing(false)
      return
    }

    try {
      // Create the appointment and get the payment intent client secret
      const res = await fetch('/api/appointments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: booking.service.id,
          date: booking.date,
          time: booking.time,
          userId,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed to create appointment')

      const { error: confirmError } = await stripe.confirmPayment({
        elements,
        clientSecret: data.clientSecret,
        confirmParams: { return_url: `${window.location.origin}/appointments/${data.appointmentId}` },
        redirect: 'if_required',
      })

      if (confirmError) {
        // Cancel the appointment since payment failed
        await fetch('/api/appointments/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appointmentId: data.appointmentId }),
        })
        setError(confirmError.message ?? 'Payment failed')
      } else {
        onSuccess(data.appointmentId, data.paymentIntentId)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Summary */}
      <div className="bg-muted/30 border border-border rounded-xl p-4 flex flex-col gap-3">
        <p className="text-foreground font-semibold text-sm">Booking Summary</p>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Scissors className="w-4 h-4 text-primary" />
          <span>{booking.service?.name}</span>
          <span className="ml-auto text-foreground font-bold">{formatCents(booking.service?.price_cents ?? 0)}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="w-4 h-4 text-primary" />
          <span>{booking.date ? formatDate(booking.date) : ''}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="w-4 h-4 text-primary" />
          <span>{booking.time ? formatTime(booking.time) : ''}</span>
        </div>
        <div className="border-t border-border pt-3 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Charged now (hold)</span>
          <span className="text-primary font-bold">$1.00</span>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Remaining balance charged after appointment</span>
          <span>{formatCents((booking.service?.price_cents ?? 0) - 100)}</span>
        </div>
      </div>

      <div>
        <p className="text-foreground font-medium text-sm mb-3 flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-primary" />
          Payment Details
        </p>
        <PaymentElement options={{ layout: 'tabs' }} />
      </div>

      {error && (
        <p className="text-destructive text-sm bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">
          {error}
        </p>
      )}

      <Button
        type="submit"
        disabled={!stripe || processing}
        className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 font-medium text-base disabled:opacity-50"
      >
        {processing ? 'Processing...' : 'Confirm & Pay $1.00 Hold'}
      </Button>
      <p className="text-center text-muted-foreground text-xs">
        Your card will be charged $1.00 now to hold your appointment. The full service amount is charged after your visit.
      </p>
    </form>
  )
}

export default function PaymentStep(props: Props) {
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [error, setError] = useState('')

  const initPayment = useCallback(async () => {
    try {
      const res = await fetch('/api/stripe/setup-intent', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setClientSecret(data.clientSecret)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to initialize payment')
    }
  }, [])

  useEffect(() => { initPayment() }, [initPayment])

  if (error) {
    return (
      <div>
        <h2 className="font-serif text-2xl text-foreground mb-2">Payment</h2>
        <p className="text-destructive text-sm">{error}</p>
      </div>
    )
  }

  if (!clientSecret) {
    return (
      <div className="flex flex-col gap-5">
        <h2 className="font-serif text-2xl text-foreground">Payment</h2>
        <div className="text-muted-foreground text-sm text-center py-8">Setting up secure payment...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-serif text-2xl text-foreground">Payment</h2>
        <p className="text-muted-foreground text-sm mt-1">Secure your appointment with a $1.00 hold</p>
      </div>
      <Elements
        stripe={stripePromise}
        options={{ clientSecret, appearance: STRIPE_APPEARANCE, currency: 'usd' }}
      >
        <CheckoutForm {...props} />
      </Elements>
    </div>
  )
}
