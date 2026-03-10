import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Scissors, Clock, CreditCard, Bell, Calendar, Star, ChevronRight } from 'lucide-react'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: services } = await supabase.from('services').select('*').eq('is_active', true).order('price_cents')

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
              <Scissors className="w-4 h-4 text-primary" />
            </div>
            <span className="font-serif text-lg text-foreground">The Barber Shop</span>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                  <Link href="/appointments">My Bookings</Link>
                </Button>
                <Button asChild size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <Link href="/book">Book Now</Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                  <Link href="/auth/login">Sign In</Link>
                </Button>
                <Button asChild size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <Link href="/book">Book Now</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-5xl mx-auto px-4 pt-16 pb-20 text-center">
          <div className="inline-flex items-center gap-1.5 text-primary text-sm font-medium border border-primary/30 bg-primary/5 rounded-full px-3 py-1 mb-6">
            <Star className="w-3.5 h-3.5 fill-primary" />
            Premium Barbershop Experience
          </div>
          <h1 className="font-serif text-5xl md:text-7xl text-foreground leading-tight text-balance mb-6">
            Look Sharp.<br />
            <span className="text-primary">Feel Confident.</span>
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed max-w-xl mx-auto mb-10 text-pretty">
            Book your appointment online in seconds. Choose your service, pick a time, and we handle the rest — including automatic payment on completion.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-8 text-base font-medium w-full sm:w-auto">
              <Link href="/book">
                Book an Appointment
                <ChevronRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>
            {!user && (
              <Button asChild variant="outline" size="lg" className="border-border text-foreground hover:bg-muted h-12 px-8 text-base w-full sm:w-auto">
                <Link href="/auth/sign-up">Create Account</Link>
              </Button>
            )}
          </div>
        </section>

        {/* Features */}
        <section className="border-y border-border bg-card/40">
          <div className="max-w-5xl mx-auto px-4 py-14 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: Calendar, title: 'Easy Booking', desc: 'Pick a date and time that works for you from our live availability calendar.' },
              { icon: CreditCard, title: 'Secure Payment', desc: 'A $1 hold secures your appointment. Full payment processes automatically when you\'re done.' },
              { icon: Bell, title: 'SMS Reminders', desc: 'Get text notifications before your appointment so you never miss a session.' },
              { icon: Clock, title: 'No Waiting', desc: 'Show up on time and get right in the chair. Your slot is reserved just for you.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex flex-col gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="text-foreground font-semibold">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Services */}
        {services && services.length > 0 && (
          <section className="max-w-5xl mx-auto px-4 py-16">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="font-serif text-3xl text-foreground">Our Services</h2>
                <p className="text-muted-foreground text-sm mt-1">Every cut crafted with care</p>
              </div>
              <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90 hidden sm:flex">
                <Link href="/book">Book Now</Link>
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.map(service => (
                <div key={service.id} className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 hover:border-primary/40 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-foreground font-semibold">{service.name}</h3>
                    <span className="text-primary font-bold text-lg whitespace-nowrap">
                      ${(service.price_cents / 100).toFixed(2)}
                    </span>
                  </div>
                  {service.description && (
                    <p className="text-muted-foreground text-sm leading-relaxed">{service.description}</p>
                  )}
                  <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
                    <Clock className="w-3.5 h-3.5" />
                    {service.duration_minutes} min
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-center mt-8">
              <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90 sm:hidden h-11 px-8">
                <Link href="/book">Book an Appointment</Link>
              </Button>
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="bg-primary/5 border-t border-primary/20">
          <div className="max-w-5xl mx-auto px-4 py-16 text-center">
            <h2 className="font-serif text-4xl text-foreground text-balance mb-4">Ready for a fresh cut?</h2>
            <p className="text-muted-foreground mb-8 text-pretty">Book online in under 2 minutes. $1 secures your spot.</p>
            <Button asChild size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-10 text-base font-medium">
              <Link href="/book">Schedule Your Visit</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-muted-foreground text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Scissors className="w-4 h-4 text-primary" />
          <span className="font-serif text-foreground">The Barber Shop</span>
        </div>
        <p>© {new Date().getFullYear()} All rights reserved.</p>
      </footer>
    </div>
  )
}
