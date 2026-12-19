import * as React from 'react'
import { cn } from '@/lib/utils'

export function FilterChip({
  active,
  dotColor,
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean
  dotColor?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active
          ? 'border-amber-600 bg-primary text-primary-foreground shadow-xs'
          : 'border-border bg-white text-stone-700 hover:border-amber-500/60 hover:bg-amber-50',
        className
      )}
      {...props}
    >
      {dotColor && (
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0 border border-black/15"
          style={{ backgroundColor: active ? '#fff' : dotColor }}
        />
      )}
      {children}
    </button>
  )
}
