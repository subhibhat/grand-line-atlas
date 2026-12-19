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
                  whileHover={{ y: -5, rotate: -0.4, scale: 1.01 }}
                  className="wanted-poster group relative flex flex-col rounded-xl border border-[#d6c3a0] bg-[#fffcf5] p-2 shadow-md transition-shadow hover:shadow-xl text-[#162538]"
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
                      'absolute top-3.5 right-3.5 z-30 grid h-7 w-7 place-items-center rounded-lg border transition-colors cursor-pointer shadow-xs',
                      isSaved
                        ? 'border-[#a33826] bg-[#a33826] text-white'
                        : 'border-[#ab782e]/50 bg-[#fffcf5]/90 text-[#726a5d] hover:text-[#162538]'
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
                    className="relative block w-full aspect-[772/1154] overflow-hidden rounded-lg bg-[#e8d6b2] cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-ring"
                  >
                    {/* Character art inside the official transparent photo window */}
                    <div className="absolute left-[9.58%] top-[21.84%] w-[82.64%] h-[41.94%] overflow-hidden bg-gradient-to-b from-[#f3e6c8] to-[#e4cfa2]">
                      <img
                        src={c.image_url || c.face_url}
                        alt={c.name_th}
                        loading="lazy"
                        className="h-full w-full object-contain p-1 mix-blend-multiply sepia-[0.1] contrast-[1.04] transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </div>

                    {/* Authentic One Piece Wanted Poster frame */}
                    <img
                      src="/assets/wanted/one-piece-wanted.png"
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10 h-full w-full object-fill select-none"
                    />

                    {/* Status pill inside top-left of photo window */}
                    <span
                      className={cn(
                        'absolute left-[11.5%] top-[23.4%] z-20 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-xs',
                        st.badgeClass
                      )}
                    >
                      {st.label}
                    </span>

                    {/* Character English Name in official WANTED name slot */}
                    <div className="pointer-events-none absolute left-[10.5%] top-[71.58%] z-20 flex h-[9.88%] w-[77.5%] items-center justify-center px-1">
                      <span className="wanted-serif text-center font-black uppercase tracking-[0.02em] text-[#3a2614] leading-[1.08] text-[clamp(11px,1.2vw,15px)]">
                        {c.name_en}
                      </span>
                    </div>

                    {/* Bounty amount with official Belly symbol */}
                    <div className="pointer-events-none absolute left-[10.62%] top-[83.02%] z-20 flex h-[7.37%] w-[76.68%] items-center justify-center gap-1.5 px-1">
                      {c.bounty_num > 0 ? (
                        <>
                          <img
                            src="/assets/wanted/belly.png"
                            alt="฿"
                            aria-hidden="true"
                            className="h-[62%] w-auto object-contain opacity-90"
                          />
                          <span className="wanted-serif font-black tracking-[0.07em] text-[#3a2614] leading-none text-[clamp(13px,1.5vw,18px)]">
                            {c.bounty_num.toLocaleString('en-US')}-
                          </span>
                        </>
                      ) : (
                        <span className="wanted-serif font-black tracking-[0.12em] text-[#5e462d] leading-none text-[clamp(11px,1.2vw,14px)]">
                          NO BOUNTY
                        </span>
                      )}
                    </div>
                  </a>

                  {/* Compact Thai name & Haki/Issuer metadata below poster */}
                  <div className="mt-2 px-1 pb-0.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#162538] truncate">{c.name_th}</div>
                      {c.bounty_issuer === 'cross_guild' && (
                        <div className="text-[10px] font-bold text-[#a33826] truncate">
                          ค่าหัวล่าทหารเรือ (Cross Guild)
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap justify-end gap-1 shrink-0">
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
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
