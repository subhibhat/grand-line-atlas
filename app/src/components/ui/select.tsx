import * as React from 'react'
import { cn } from '@/lib/utils'

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-10 rounded-xl border border-border bg-white/90 px-3.5 text-sm font-medium text-foreground shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
        className
      )}
      {...props}
    />
  )
)
Select.displayName = 'Select'
