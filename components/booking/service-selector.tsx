'use client'

import { type Service, formatCents } from '@/lib/types'
import { Clock, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  services: Service[]
  selected: Service | null
  onSelect: (s: Service) => void
}

export default function ServiceSelector({ services, selected, onSelect }: Props) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-serif text-2xl text-foreground">Choose a Service</h2>
        <p className="text-muted-foreground text-sm mt-1">Select the service you&apos;d like to book</p>
      </div>

      <div className="flex flex-col gap-3">
        {services.map(service => {
          const isSelected = selected?.id === service.id
          return (
            <button
              key={service.id}
              onClick={() => onSelect(service)}
              className={cn(
                'w-full text-left rounded-lg border p-4 transition-all duration-150 cursor-pointer',
                isSelected
                  ? 'border-primary bg-primary/5 ring-1 ring-primary/40'
                  : 'border-border bg-muted/20 hover:border-primary/40 hover:bg-muted/40'
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-foreground font-semibold">{service.name}</span>
                    {isSelected && (
                      <span className="flex-shrink-0 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-primary-foreground" />
                      </span>
                    )}
                  </div>
                  {service.description && (
                    <p className="text-muted-foreground text-sm mt-1 leading-relaxed">{service.description}</p>
                  )}
                  <div className="flex items-center gap-1 text-muted-foreground text-xs mt-2">
                    <Clock className="w-3.5 h-3.5" />
                    {service.duration_minutes} min
                  </div>
                </div>
                <span className={cn(
                  'text-lg font-bold flex-shrink-0',
                  isSelected ? 'text-primary' : 'text-foreground'
                )}>
                  {formatCents(service.price_cents)}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
