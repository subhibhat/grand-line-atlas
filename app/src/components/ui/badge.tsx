import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#ab782e]/35 bg-[#f5e7c6] text-[#7a4e15]',
        secondary: 'border-[#e2d7c4] bg-[#efe7d6] text-[#3b4145]',
        destructive: 'border-[#a33826]/30 bg-[#a33826]/10 text-[#a33826]',
        outline: 'border-[#e2d7c4] text-[#162538]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}
