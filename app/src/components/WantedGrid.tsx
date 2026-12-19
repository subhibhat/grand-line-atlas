import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bookmark } from 'lucide-react'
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
  bookmarks,
  bookmarksOnly,
  onToggleBookmark,
  onSelectCharacter,
}: {
  data: AtlasData
  bookmarks: Set<string>
  bookmarksOnly: boolean
  onToggleBookmark: (slug: string) => void
  onSelectCharacter: (slug: string) => void
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | CharacterStatus | 'conqueror'>('all')
  const [sortBy, setSortBy] = useState<'default' | 'bounty_desc' | 'name'>('default')

  const filtered = useMemo(() => {
    const base = data.characters.filter((c) => {
      if (bookmarksOnly && !bookmarks.has(`char:${c.slug}`)) return false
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
  }, [data.characters, statusFilter, sortBy, bookmarksOnly, bookmarks])

  return (
    <div className="space-y-5">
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

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#e2d7c4] bg-[#fffcf5] p-10 text-center space-y-3 shadow-xs">
          <p className="text-sm font-medium text-[#3b4145]">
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
              const isSaved = bookmarks.has(`char:${c.slug}`)
              return (
                <motion.div
                  layout
                  key={c.slug}
                  initial={{ opacity: 0, y: 18, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.015, 0.22) }}
                  whileHover={{ y: -5, rotate: -0.5, scale: 1.01 }}
                  className="wanted-poster group relative flex flex-col justify-between rounded-xl border-[2.5px] border-[#8b6234] px-4 py-3.5 text-[#162538]"
                >
                  <button
                    type="button"
                    aria-label={isSaved ? 'เอาออกจากบุ๊กมาร์ก' : 'บันทึกบุ๊กมาร์ก'}
                    aria-pressed={isSaved}
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleBookmark(c.slug)
                    }}
                    className={cn(
                      'absolute top-2.5 right-2.5 z-10 grid h-7 w-7 place-items-center rounded-lg border transition-colors cursor-pointer',
                      isSaved
                        ? 'border-[#a33826] bg-[#a33826] text-white'
                        : 'border-[#ab782e]/40 bg-[#fffcf5]/80 text-[#726a5d] hover:text-[#162538]'
                    )}
                  >
                    <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>

                  <a
                    href={`#char-${c.slug}`}
                    onClick={(e) => {
                      e.preventDefault()
                      onSelectCharacter(c.slug)
                    }}
                    aria-label={`เปิดใบประกาศจับ ${c.name_th} (${c.name_en}) ค่าหัว ${formatPosterBounty(c.bounty_num)}`}
                    className="flex flex-col justify-between h-full text-left cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-ring rounded-lg"
                  >
                    <div>
                      <div className="wanted-serif text-center text-[26px] leading-none font-black tracking-[0.2em] text-[#162538] pb-1.5 border-b-2 border-[#ab782e]/60">
                        WANTED
                      </div>

                      <div className="relative mt-2.5 aspect-[6/5] w-full overflow-hidden rounded-lg border-2 border-[#8b6234]/80 bg-gradient-to-b from-[#f5ebd4] to-[#e9d8b3] shadow-inner">
                        <img
                          src={c.image_url || c.face_url}
                          alt={c.name_th}
                          loading="lazy"
                          className="h-full w-full object-contain p-1 mix-blend-multiply sepia-[0.12] contrast-[1.04] transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                        <span
                          className={cn(
                            'absolute top-2 left-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-xs',
                            st.badgeClass
                          )}
                        >
                          {st.label}
                        </span>
                      </div>

                      <div className="wanted-serif mt-2 text-center text-[12px] font-extrabold tracking-[0.24em] text-[#3b4145]">
                        DEAD OR ALIVE
                      </div>

                      <div className="mt-1 text-center">
                        <div className="wanted-serif text-lg font-black uppercase tracking-wide text-[#162538] leading-tight">
                          {c.name_en}
                        </div>
                        <div className="text-xs font-bold text-[#726a5d] mt-0.5">{c.name_th}</div>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-[#ab782e]/35">
                      <div className="wanted-serif text-center text-[18px] font-black tracking-wide text-[#162538]">
                        {formatPosterBounty(c.bounty_num)}
                      </div>
                      {c.bounty_issuer === 'cross_guild' && (
                        <div className="mt-0.5 text-center text-[10px] font-bold text-[#a33826]">
                          ค่าหัวล่าทหารเรือ (Cross Guild)
                        </div>
                      )}

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {c.haki?.slice(0, 3).map((h) => (
                            <span
                              key={h}
                              title={HAKI_META[h]?.label}
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#162538]/10 text-[#162538]"
                            >
                              {HAKI_META[h]?.short}
                            </span>
                          ))}
                        </div>
                        <span
                          className={cn(
                            'wanted-serif text-[11px] font-black tracking-[0.18em] shrink-0',
                            c.bounty_issuer === 'cross_guild' ? 'text-[#a33826]' : 'text-[#726a5d]'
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
                  </a>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
