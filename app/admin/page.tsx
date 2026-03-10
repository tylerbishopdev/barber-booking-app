import { createClient } from '@/lib/supabase/server'
import { formatCents } from '@/lib/types'
import { Calendar, CreditCard, Users, CheckCircle } from 'lucide-react'

export default async function AdminDashboard() {
  const supabase = await createClient()
  const today = new Date().toISOString().slice(0, 10)

  const [
    { count: totalAppts },
    { count: todayAppts },
    { data: revenue },
    { count: totalCustomers },
  ] = await Promise.all([
    supabase.from('appointments').select('*', { count: 'exact', head: true }).eq('status', 'confirmed'),
    supabase.from('appointments').select('*', { count: 'exact', head: true }).eq('appointment_date', today).eq('status', 'confirmed'),
    supabase.from('appointments').select('service_amount_cents').eq('status', 'completed'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
  ])

  const totalRevenue = (revenue ?? []).reduce((sum, a) => sum + a.service_amount_cents, 0)

  const stats = [
    { label: "Today's Appointments", value: String(todayAppts ?? 0), icon: Calendar, color: 'text-primary' },
    { label: 'Active Bookings', value: String(totalAppts ?? 0), icon: CheckCircle, color: 'text-green-400' },
    { label: 'Total Revenue', value: formatCents(totalRevenue), icon: CreditCard, color: 'text-primary' },
    { label: 'Total Customers', value: String(totalCustomers ?? 0), icon: Users, color: 'text-primary' },
  ]

  const { data: upcoming } = await supabase
    .from('appointments')
    .select('*, services(name), profiles:user_id(first_name, last_name)')
    .eq('status', 'confirmed')
    .gte('appointment_date', today)
    .order('appointment_date', { ascending: true })
    .order('start_time', { ascending: true })
    .limit(10)

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-serif text-3xl text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-muted-foreground text-xs font-medium">{label}</p>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="text-foreground text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-foreground font-semibold mb-4">Upcoming Appointments</h2>
        {!upcoming?.length ? (
          <div className="text-center text-muted-foreground py-10 border border-dashed border-border rounded-xl text-sm">
            No upcoming appointments
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-muted-foreground font-medium px-4 py-3">Customer</th>
                  <th className="text-left text-muted-foreground font-medium px-4 py-3 hidden sm:table-cell">Service</th>
                  <th className="text-left text-muted-foreground font-medium px-4 py-3">Date</th>
                  <th className="text-left text-muted-foreground font-medium px-4 py-3">Time</th>
                  <th className="text-right text-muted-foreground font-medium px-4 py-3">Amount</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((appt, i) => (
                  <tr key={appt.id} className={i < upcoming.length - 1 ? 'border-b border-border' : ''}>
                    <td className="px-4 py-3 text-foreground">
                      {appt.profiles ? `${appt.profiles.first_name} ${appt.profiles.last_name}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{appt.services?.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{appt.appointment_date}</td>
                    <td className="px-4 py-3 text-muted-foreground">{appt.start_time.slice(0, 5)}</td>
                    <td className="px-4 py-3 text-primary font-bold text-right">{formatCents(appt.service_amount_cents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
