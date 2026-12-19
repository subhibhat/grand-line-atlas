import * as React from 'react'
import { cn } from '@/lib/utils'

export function PageToolbar({
  title,
  subtitle,
  rightSlot,
  children,
  className,
}: {
  title?: string
  subtitle?: string
  rightSlot?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        'relative z-20 rounded-2xl border border-[#e2d7c4] bg-[#fffcf5] p-4 sm:p-5 shadow-xs space-y-3.5',
        className
      )}
    >
      {(title || rightSlot) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {title && <h2 className="text-lg sm:text-xl font-bold text-[#162538]">{title}</h2>}
            {subtitle && <p className="text-xs sm:text-sm text-[#726a5d] mt-0.5">{subtitle}</p>}
          </div>
          {rightSlot && <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>}
        </div>
      )}
      {children}
    </section>
  )
}
