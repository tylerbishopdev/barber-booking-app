'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Scissors } from 'lucide-react'

export default function SignUpPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    smsOptIn: false,
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function update(field: string, value: string | boolean) {
    setForm(f => ({ ...f, [field]: value }))
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo:
          process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ||
          `${window.location.origin}/auth/confirm`,
        data: {
          first_name: form.firstName,
          last_name: form.lastName,
          phone: form.phone,
          sms_opt_in: form.smsOptIn,
        },
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/auth/sign-up-success')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
            <Scissors className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-serif text-3xl text-foreground text-balance text-center">The Barber Shop</h1>
        </div>

        <Card className="bg-card border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-foreground text-xl">Create your account</CardTitle>
            <CardDescription className="text-muted-foreground">Book your first appointment in minutes</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignUp} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="firstName" className="text-foreground text-sm">First name</Label>
                  <Input
                    id="firstName"
                    value={form.firstName}
                    onChange={e => update('firstName', e.target.value)}
                    required
                    className="bg-input border-border text-foreground h-11 text-base"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="lastName" className="text-foreground text-sm">Last name</Label>
                  <Input
                    id="lastName"
                    value={form.lastName}
                    onChange={e => update('lastName', e.target.value)}
                    required
                    className="bg-input border-border text-foreground h-11 text-base"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email" className="text-foreground text-sm">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={e => update('email', e.target.value)}
                  required
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground h-11 text-base"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="phone" className="text-foreground text-sm">Phone number</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={form.phone}
                  onChange={e => update('phone', e.target.value)}
                  required
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground h-11 text-base"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="password" className="text-foreground text-sm">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={e => update('password', e.target.value)}
                  minLength={8}
                  required
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground h-11 text-base"
                />
              </div>

              <div className="flex items-start gap-3 p-3 rounded-md border border-border bg-muted/30">
                <Checkbox
                  id="smsOptIn"
                  checked={form.smsOptIn}
                  onCheckedChange={v => update('smsOptIn', Boolean(v))}
                  className="mt-0.5 border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                />
                <div>
                  <Label htmlFor="smsOptIn" className="text-foreground text-sm font-medium cursor-pointer">
                    Receive SMS notifications
                  </Label>
                  <p className="text-muted-foreground text-xs mt-0.5 leading-relaxed">
                    Get text reminders for upcoming appointments and booking confirmations.
                  </p>
                </div>
              </div>

              {error && (
                <p className="text-destructive text-sm bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="bg-primary text-primary-foreground hover:bg-primary/90 h-11 font-medium mt-1"
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </Button>
            </form>

            <p className="text-center text-muted-foreground text-sm mt-5">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-primary hover:text-primary/80 underline underline-offset-2">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
