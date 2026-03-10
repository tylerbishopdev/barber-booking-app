'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Scissors, Calendar, Briefcase, CreditCard, Bell, LayoutDashboard } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/appointments', label: 'Appointments', icon: Calendar, exact: false },
  { href: '/admin/availability', label: 'Availability', icon: Clock, exact: false },
  { href: '/admin/services', label: 'Services', icon: Briefcase, exact: false },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard, exact: false },
  { href: '/admin/notifications', label: 'Notifications', icon: Bell, exact: false },
]

// Need Clock from lucide
import { Clock } from 'lucide-react'

export default function AdminNav() {
  const pathname = usePathname()

  return (
    <aside className="bg-sidebar border-b md:border-b-0 md:border-r border-sidebar-border md:w-56 md:min-h-screen flex-shrink-0">
      <div className="flex md:flex-col gap-0">
        {/* Logo */}
        <div className="px-4 py-4 border-b border-sidebar-border hidden md:flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
            <Scissors className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-sidebar-foreground font-serif text-sm leading-tight">The Barber Shop</p>
            <p className="text-muted-foreground text-xs">Admin Panel</p>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex md:flex-col p-2 gap-0.5 flex-1 overflow-x-auto md:overflow-x-visible">
          {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
            const isActive = exact ? pathname === href : pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
                  isActive
                    ? 'bg-sidebar-primary/10 text-sidebar-primary'
                    : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent'
                )}
              >
                <Icon className={cn('w-4 h-4 flex-shrink-0', isActive ? 'text-sidebar-primary' : '')} />
                <span className="hidden md:block">{label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Sign out */}
        <div className="p-2 hidden md:block border-t border-sidebar-border">
          <form action="/auth/sign-out" method="POST">
            <button type="submit" className="w-full text-left text-sm text-muted-foreground hover:text-foreground px-3 py-2.5 rounded-lg hover:bg-sidebar-accent transition-colors">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </aside>
  )
}
