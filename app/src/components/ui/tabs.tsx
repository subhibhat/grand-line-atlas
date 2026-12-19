import * as React from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface TabsContextValue {
  value: string
  onValueChange: (val: string) => void
  baseId: string
}

const TabsContext = React.createContext<TabsContextValue | null>(null)

export function Tabs({
  value,
  onValueChange,
  className,
  children,
}: {
  value: string
  onValueChange: (val: string) => void
  className?: string
  children: React.ReactNode
}) {
  const baseId = React.useId()
  return (
    <TabsContext.Provider value={{ value, onValueChange, baseId }}>
      <div className={cn('w-full', className)}>{children}</div>
    </TabsContext.Provider>
  )
}

export function TabsList({
  className,
  'aria-label': ariaLabel = 'สลับมุมมองหลัก',
  children,
}: {
  className?: string
  'aria-label'?: string
  children: React.ReactNode
}) {
  const listRef = React.useRef<HTMLDivElement>(null)

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const tabs = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []
    )
    if (!tabs.length) return
    const idx = tabs.indexOf(document.activeElement as HTMLButtonElement)
    if (idx === -1) return

    let nextIdx: number | null = null
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = tabs.length - 1

    if (nextIdx !== null) {
      e.preventDefault()
      tabs[nextIdx].focus()
      tabs[nextIdx].click()
    }
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        'inline-flex items-center justify-center rounded-xl border border-border bg-card/90 p-1 text-muted-foreground',
        className
      )}
    >
      {children}
    </div>
  )
}

export function TabsTrigger({
  value,
  className,
  children,
}: {
  value: string
  className?: string
  children: React.ReactNode
}) {
  const ctx = React.useContext(TabsContext)
  const active = ctx?.value === value
  const tabId = `${ctx?.baseId}-tab-${value}`
  const panelId = `${ctx?.baseId}-panel-${value}`

  return (
    <motion.button
      id={tabId}
      role="tab"
      type="button"
      aria-selected={active}
      aria-controls={panelId}
      tabIndex={active ? 0 : -1}
      whileTap={{ scale: 0.96 }}
      onClick={() => ctx?.onValueChange(value)}
      className={cn(
        'relative inline-flex min-h-[36px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active ? 'text-stone-950 font-bold' : 'text-muted-foreground hover:text-foreground',
        className
      )}
    >
      {active && (
        <motion.span
          layoutId="activeTabPill"
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className="absolute inset-0 rounded-lg bg-gradient-to-r from-yellow-400 to-amber-500 shadow-md shadow-amber-500/25"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </motion.button>
  )
}
