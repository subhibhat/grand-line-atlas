import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <div className="relative inline-flex items-center">
      <select
        ref={ref}
        className={cn(
          'h-9 appearance-none rounded-xl border border-border bg-white/95 pl-3.5 pr-9 text-xs sm:text-sm font-medium text-foreground leading-none shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 h-4 w-4 text-stone-500"
      />
    </div>
  )
)
Select.displayName = 'Select'
