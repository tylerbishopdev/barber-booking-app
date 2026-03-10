export interface Profile {
  id: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  sms_opt_in: boolean
  created_at: string
}

export interface Service {
  id: string
  name: string
  description: string | null
  duration_minutes: number
  price_cents: number
  is_active: boolean
  created_at: string
}

export interface AvailabilityRule {
  id: string
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
}

export interface AvailabilityOverride {
  id: string
  date: string
  is_available: boolean
  custom_start: string | null
  custom_end: string | null
  note: string | null
  created_at: string
}

export interface Appointment {
  id: string
  user_id: string
  service_id: string
  appointment_date: string
  start_time: string
  end_time: string
  status: 'confirmed' | 'completed' | 'cancelled'
  stripe_payment_intent_id: string | null
  hold_amount_cents: number
  service_amount_cents: number
  notes: string | null
  created_at: string
  services?: Service
  profiles?: Profile
}

export interface NotificationLog {
  id: string
  appointment_id: string | null
  user_id: string | null
  message: string
  phone: string | null
  status: string
  sent_at: string
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00')
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
