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
            className="fixed inset-0 bg-stone-950/45 backdrop-blur-sm"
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
  children,
}: {
  className?: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      initial={{ x: '100%', opacity: 0.6 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0.5 }}
      transition={{ type: 'spring', stiffness: 360, damping: 34 }}
      className={cn(
        'fixed inset-y-0 right-0 z-50 w-[92vw] sm:w-full max-w-[460px] border-l-2 border-amber-500/40 bg-gradient-to-b from-[#fffdf8] to-[#f7edd6] p-4 sm:p-6 shadow-2xl overflow-y-auto text-foreground',
        className
      )}
    >
      <motion.button
        type="button"
        whileHover={{ scale: 1.08, rotate: 90 }}
        whileTap={{ scale: 0.92 }}
        onClick={onClose}
        aria-label="ปิด"
        className="sticky top-0 float-right inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground hover:border-primary hover:text-primary cursor-pointer"
      >
        <X className="h-4 w-4" />
      </motion.button>
      {children}
    </motion.div>
  )
}
