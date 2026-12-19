import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import {
  type AtlasData,
  type CharacterStatus,
  HAKI_META,
  STATUS_META,
  formatBountyTh,
} from '@/types'
import { cn } from '@/lib/utils'

export function WantedGrid({
  data,
  onSelectCharacter,
}: {
  data: AtlasData
  onSelectCharacter: (slug: string) => void
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | CharacterStatus | 'conqueror'>('all')
  const [sortBy, setSortBy] = useState<'default' | 'bounty_desc' | 'name'>('default')

  const filtered = useMemo(() => {
    const base = data.characters.filter((c) => {
      if (statusFilter === 'all') return true
      if (statusFilter === 'conqueror') return c.haki?.includes('conqueror')
      return c.status === statusFilter
    })
    if (sortBy === 'bounty_desc') {
      return [...base].sort((a, b) => b.bounty_num - a.bounty_num)
    }
    if (sortBy === 'name') {
      return [...base].sort((a, b) => a.name_th.localeCompare(b.name_th, 'th'))
    }
    return base
  }, [data.characters, statusFilter, sortBy])

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <Button
            size="sm"
            variant={statusFilter === 'all' ? 'default' : 'outline'}
            className="rounded-full shrink-0"
            onClick={() => setStatusFilter('all')}
          >
            สถานะทั้งหมด ({data.characters.length})
          </Button>
          {(Object.entries(STATUS_META) as [CharacterStatus, { label: string }][]).map(
            ([key, meta]) => (
              <Button
                key={key}
                size="sm"
                variant={statusFilter === key ? 'default' : 'outline'}
                className="rounded-full shrink-0"
                onClick={() => setStatusFilter(key)}
              >
                {meta.label}
              </Button>
            )
          )}
          <Button
            size="sm"
            variant={statusFilter === 'conqueror' ? 'default' : 'outline'}
            className="rounded-full shrink-0"
            onClick={() => setStatusFilter('conqueror')}
          >
            👑 มีฮาคิราชันย์ ({data.characters.filter((c) => c.haki?.includes('conqueror')).length})
          </Button>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <label htmlFor="charSort">เรียงตาม:</label>
          <select
            id="charSort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'default' | 'bounty_desc' | 'name')}
            className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="default">ตัวละครหลักแนะนำ</option>
            <option value="bounty_desc">ค่าหัวสูงสุด → ต่ำสุด</option>
            <option value="name">ชื่อ (ก-ฮ / A-Z)</option>
          </select>
        </div>
      </div>

      <motion.div
        layout
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
      >
        <AnimatePresence mode="popLayout">
          {filtered.map((c, idx) => {
            const f = data.factions[c.faction]
            const st = STATUS_META[c.status]
            return (
              <motion.div
                layout
                key={c.slug}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.018, 0.25) }}
                whileHover={{ y: -6, rotate: -0.6, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectCharacter(c.slug)}
                className="wanted-poster group flex flex-col gap-2 rounded-xl border-[3px] border-[#6b4c23] p-3.5 text-[#2b1d0e] cursor-pointer"
              >
                <div className="wanted-serif border-b-2 border-[#7c582b] pb-0.5 text-center text-xl font-extrabold tracking-[0.18em] text-[#3a230b]">
                  WANTED
                </div>

                <div className="relative h-40 w-full overflow-hidden rounded border-2 border-[#5c3d1a] bg-[#2b1d0e]">
                  <img
                    src={c.image_url}
                    alt={c.name_th}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                <div className="wanted-serif text-center text-[10px] font-bold tracking-[0.2em] text-[#5c3d1a]">
                  DEAD OR ALIVE
                </div>

                <div className="text-center leading-tight">
                  <div className="text-base font-bold text-[#1e1206]">{c.name_th}</div>
                  <div className="text-[11px] font-semibold text-[#6b4c23]">{c.name_en}</div>
                </div>

                <div className="wanted-serif rounded border border-dashed border-[#7c2d12]/35 bg-[#7c2d12]/10 py-1 px-2 text-center text-sm font-extrabold text-[#7c2d12]">
                  {formatBountyTh(c.bounty_num)}
                </div>

                <div className="flex flex-wrap justify-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-bold',
                      st.badgeClass
                    )}
                  >
                    {st.label}
                  </span>
                  <span
                    className="inline-flex items-center rounded-full border bg-white/95 px-2 py-0.5 text-[10.5px] font-bold"
                    style={{ color: f.color, borderColor: f.color }}
                  >
                    {f.name_th}
                  </span>
                </div>

                <div className="text-center text-xs font-semibold text-[#452c11]">{c.role_th}</div>
                {c.haki && c.haki.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1">
                    {c.haki.map((h) => (
                      <span
                        key={h}
                        className={cn(
                          'inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold',
                          HAKI_META[h]?.cls
                        )}
                      >
                        {HAKI_META[h]?.short}
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-center text-[11.5px] leading-snug text-[#4a3520] line-clamp-3">
                  {c.summary_th}
                </p>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
