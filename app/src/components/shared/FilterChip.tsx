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
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active
          ? 'border-[#902f21] bg-[#a33826] text-[#fffcf5] shadow-xs'
          : 'border-[#e2d7c4] bg-[#fffcf5] text-[#162538] hover:border-[#ab782e] hover:bg-[#f5e7c6]/60',
        className
      )}
      {...props}
    >
      {dotColor && (
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0 border border-black/15"
          style={{ backgroundColor: active ? '#fffcf5' : dotColor }}
        />
      )}
      {children}
    </button>
  )
}
