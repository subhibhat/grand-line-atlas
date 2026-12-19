import * as React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Sheet({
  open,
  onOpenChange,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}) {
  const previousFocusRef = React.useRef<HTMLElement | null>(null)

  React.useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus?.()
      previousFocusRef.current = null
    }
  }, [open])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    if (open) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#0b1b2a]/55 backdrop-blur-xs"
            onClick={() => onOpenChange(false)}
          />
          {children}
        </div>
      )}
    </AnimatePresence>
  )
}

export function SheetContent({
  className,
  onClose,
  'aria-labelledby': ariaLabelledBy,
  children,
}: {
  className?: string
  onClose: () => void
  'aria-labelledby'?: string
  children: React.ReactNode
}) {
  const panelRef = React.useRef<HTMLDivElement>(null)
  const closeBtnRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus()
    }, 30)
    return () => window.clearTimeout(timer)
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !panelRef.current) return
    const focusables = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
      )
    )
    if (!focusables.length) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <motion.div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
      onKeyDown={handleKeyDown}
      initial={{ x: '100%', opacity: 0.6 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0.5 }}
      transition={{ type: 'spring', stiffness: 360, damping: 34 }}
      className={cn(
        'fixed inset-y-0 right-0 z-50 w-[92vw] sm:w-full max-w-[490px] border-l border-[#dccfb9] bg-[#f7f1e4] p-4 sm:p-6 shadow-2xl overflow-y-auto text-[#162538] outline-none',
        className
      )}
    >
      <motion.button
        ref={closeBtnRef}
        type="button"
        whileHover={{ scale: 1.08, rotate: 90 }}
        whileTap={{ scale: 0.92 }}
        onClick={onClose}
        aria-label="ปิดหน้าต่าง"
        className="sticky top-0 float-right inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2d7c4] bg-[#fffcf5] text-[#162538] hover:border-[#a33826] hover:text-[#a33826] cursor-pointer focus-visible:ring-2 focus-visible:ring-ring shadow-2xs"
      >
        <X className="h-4 w-4" />
      </motion.button>
      {children}
    </motion.div>
  )
}
