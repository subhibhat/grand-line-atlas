import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { PageToolbar } from '@/components/shared/PageToolbar'
import { FilterChip } from '@/components/shared/FilterChip'
import {
  type AtlasData,
  type CharacterStatus,
  HAKI_META,
  STATUS_META,
} from '@/types'
import { cn } from '@/lib/utils'

function formatPosterBounty(num: number): string {
  if (!num) return 'NO BOUNTY'
  return `฿ ${num.toLocaleString('en-US')}-`
}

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
    <div className="mx-auto max-w-[1440px] space-y-5">
      <PageToolbar
        title="ทำเนียบใบประกาศจับ & สถานะตัวละคร (Wanted Posters)"
        subtitle="คลิกที่ใบประกาศจับเพื่อดูประวัติเต็ม ผลปีศาจ ฮาคิ และความสัมพันธ์"
        rightSlot={
          <>
            <Badge>
              แสดง {filtered.length} / {data.characters.length}
            </Badge>
            <Select
              id="charSort"
              aria-label="เรียงลำดับตัวละคร"
              value={sortBy}
              onValueChange={(v) => setSortBy(v as 'default' | 'bounty_desc' | 'name')}
              options={[
                { value: 'default', label: 'เรียง: ตัวละครหลักแนะนำ' },
                { value: 'bounty_desc', label: 'เรียง: ค่าหัวสูงสุด → ต่ำสุด' },
                { value: 'name', label: 'เรียง: ชื่อ (ก-ฮ / A-Z)' },
              ]}
            />
          </>
        }
      >
        <div className="flex flex-wrap gap-1.5">
          <FilterChip active={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>
            สถานะทั้งหมด ({data.characters.length})
          </FilterChip>
          {(Object.entries(STATUS_META) as [CharacterStatus, { label: string }][]).map(
            ([key, meta]) => (
              <FilterChip
                key={key}
                active={statusFilter === key}
                onClick={() => setStatusFilter(key)}
              >
                {meta.label}
              </FilterChip>
            )
          )}
          <FilterChip
            active={statusFilter === 'conqueror'}
            onClick={() => setStatusFilter('conqueror')}
          >
            👑 มีฮาคิราชันย์ ({data.characters.filter((c) => c.haki?.includes('conqueror')).length})
          </FilterChip>
        </div>
      </PageToolbar>

      {/* Authentic Anime/Manga Wanted Posters Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white/85 p-10 text-center space-y-3 shadow-sm">
          <p className="text-sm font-medium text-stone-700">
            ไม่พบใบประกาศจับที่ตรงกับตัวกรองที่เลือก
          </p>
          <Button size="sm" variant="outline" onClick={() => setStatusFilter('all')}>
            แสดงตัวละครทั้งหมด
          </Button>
        </div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {filtered.map((c, idx) => {
              const st = STATUS_META[c.status]
              return (
                <motion.button
                  type="button"
                  layout
                  key={c.slug}
                  initial={{ opacity: 0, y: 18, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.015, 0.22) }}
                  whileHover={{ y: -6, rotate: -0.6, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onSelectCharacter(c.slug)}
                  aria-label={`เปิดใบประกาศจับ ${c.name_th} (${c.name_en}) ค่าหัว ${formatPosterBounty(c.bounty_num)}`}
                  className="wanted-poster group relative flex flex-col justify-between text-left rounded-xl border-[3px] border-[#5c3d1e] px-4 py-3.5 text-[#2b1d0e] cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-ring"
                >
                  <div>
                    <div className="wanted-serif text-center text-[28px] leading-none font-black tracking-[0.2em] text-[#2a1808] pb-1.5 border-b-2 border-[#6e4c28]">
                      WANTED
                    </div>

                    <div className="relative mt-2.5 h-44 w-full overflow-hidden rounded-lg border-[2.5px] border-[#5c3d1e] bg-gradient-to-b from-[#efe0c0] to-[#e4cc9e] shadow-inner">
                      <img
                        src={c.face_url || c.image_url}
                        alt={c.name_th}
                        loading="lazy"
                        className="h-full w-full object-cover object-top mix-blend-multiply sepia-[0.14] contrast-[1.04] transition-transform duration-300 group-hover:scale-105"
                      />
                      <span
                        className={cn(
                          'absolute top-2 right-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm',
                          st.badgeClass
                        )}
                      >
                        {st.label}
                      </span>
                    </div>

                    <div className="wanted-serif mt-2 text-center text-[13px] font-extrabold tracking-[0.24em] text-[#3a220b]">
                      DEAD OR ALIVE
                    </div>

                    <div className="mt-1 text-center">
                      <div className="wanted-serif text-lg font-black uppercase tracking-wide text-[#1a0f05] leading-tight">
                        {c.name_en}
                      </div>
                      <div className="text-xs font-bold text-[#5c3d1e] mt-0.5">{c.name_th}</div>
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-[#7c582b]/40">
                    <div className="wanted-serif text-center text-[18px] font-black tracking-wide text-[#2a1606]">
                      {formatPosterBounty(c.bounty_num)}
                    </div>
                    {c.bounty_issuer === 'cross_guild' && (
                      <div className="mt-0.5 text-center text-[10px] font-bold text-red-800">
                        ค่าหัวล่าทหารเรือ (Cross Guild)
                      </div>
                    )}

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {c.haki?.slice(0, 3).map((h) => (
                          <span
                            key={h}
                            title={HAKI_META[h]?.label}
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#4a3016]/10 text-[#3a220b]"
                          >
                            {HAKI_META[h]?.short}
                          </span>
                        ))}
                      </div>
                      <span
                        className={cn(
                          'wanted-serif text-[11px] font-black tracking-[0.18em] shrink-0',
                          c.bounty_issuer === 'cross_guild' ? 'text-red-800' : 'text-[#4a3016]'
                        )}
                      >
                        {c.bounty_issuer === 'cross_guild'
                          ? 'CROSS GUILD'
                          : c.bounty_issuer === 'marine'
                          ? 'MARINE'
                          : 'OFFICIAL'}
                      </span>
                    </div>
                  </div>
                </motion.button>
              )
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
