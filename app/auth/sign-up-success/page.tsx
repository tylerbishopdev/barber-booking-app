import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Scissors, Mail } from 'lucide-react'

export default function SignUpSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
            <Scissors className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-serif text-3xl text-foreground">The Barber Shop</h1>
        </div>

        <Card className="bg-card border-border">
          <CardHeader className="pb-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-3">
              <Mail className="w-7 h-7 text-primary" />
            </div>
            <CardTitle className="text-foreground text-xl">Check your email</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-muted-foreground leading-relaxed">
              We sent a confirmation link to your email address. Click the link to activate your account and start booking.
            </p>
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90 h-11">
              <Link href="/auth/login">Back to Sign In</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
