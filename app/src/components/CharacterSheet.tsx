import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Bookmark, Check, ChevronLeft, ChevronRight, ExternalLink, Flame, Link2, Shield, Sparkles } from 'lucide-react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { FilterChip } from '@/components/shared/FilterChip'
import {
  type AtlasData,
  type Character,
  type RelType,
  DF_TYPE_META,
  HAKI_META,
  REL_META,
  STATUS_META,
  formatBountyTh,
} from '@/types'
import { cn } from '@/lib/utils'

export function CharacterSheet({
  character,
  allCharacters,
  data,
  charMap,
  isBookmarked,
  onToggleBookmark,
  open,
  onOpenChange,
  onSelectCharacter,
}: {
  character: Character | null
  allCharacters: Character[]
  data: AtlasData
  charMap: Map<string, Character>
  isBookmarked: boolean
  onToggleBookmark: () => void
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectCharacter: (slug: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const [relFilter, setRelFilter] = useState<'all' | RelType>('all')

  useEffect(() => {
    setRelFilter('all')
  }, [character?.slug])

  if (!character) return null

  const idx = allCharacters.findIndex((c) => c.slug === character.slug)
  const prevChar = idx > 0 ? allCharacters[idx - 1] : null
  const nextChar = idx >= 0 && idx < allCharacters.length - 1 ? allCharacters[idx + 1] : null

  const f = data.factions[character.faction]
  const st = STATUS_META[character.status]

  const rels = data.relationships
    .filter((r) => r.source === character.slug || r.target === character.slug)
    .map((r) => {
      const otherSlug = r.source === character.slug ? r.target : r.source
      const other = charMap.get(otherSlug)
      return other ? { ...r, other } : null
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))

  const relCounts = rels.reduce<Partial<Record<RelType, number>>>((acc, r) => {
    acc[r.type] = (acc[r.type] ?? 0) + 1
    return acc
  }, {})

  const filteredRels = relFilter === 'all' ? rels : rels.filter((r) => r.type === relFilter)

  const copyLink = () => {
    const url = `${window.location.origin}/#char-${character.slug}`
    navigator.clipboard?.writeText(url).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent aria-labelledby="char-sheet-title" onClose={() => onOpenChange(false)}>
        <motion.div
          key={character.slug}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="space-y-5 pt-1"
        >
          {/* Prev/Next + Copy Link + Bookmark Action Bar */}
          <div className="flex flex-wrap items-center gap-2 pr-12">
            <div className="inline-flex items-center rounded-xl border border-[#e2d7c4] bg-[#fffcf5] p-0.5">
              <button
                type="button"
                disabled={!prevChar}
                onClick={() => prevChar && onSelectCharacter(prevChar.slug)}
                aria-label="ตัวละครก่อนหน้า"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#162538] hover:bg-[#f5e7c6] disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                ก่อนหน้า
              </button>
              <span className="px-2 text-[11px] font-bold text-[#726a5d]">
                {idx + 1} / {allCharacters.length}
              </span>
              <button
                type="button"
                disabled={!nextChar}
                onClick={() => nextChar && onSelectCharacter(nextChar.slug)}
                aria-label="ตัวละครถัดไป"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#162538] hover:bg-[#f5e7c6] disabled:opacity-35 cursor-pointer"
              >
                ถัดไป
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={copyLink}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e2d7c4] bg-[#fffcf5] px-2.5 text-xs font-semibold text-[#162538] hover:border-[#ab782e] cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Link2 className="h-3.5 w-3.5" />}
              <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleBookmark}
              aria-pressed={isBookmarked}
              className={cn(
                'inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold cursor-pointer',
                isBookmarked
                  ? 'border-[#a33826] bg-[#a33826] text-white'
                  : 'border-[#e2d7c4] bg-[#fffcf5] text-[#162538] hover:border-[#ab782e]'
              )}
            >
              <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? 'บันทึกแล้ว' : 'บุ๊กมาร์ก'}</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="h-24 w-24 rounded-2xl border-2 border-[#ab782e] bg-gradient-to-b from-[#f5e7c8] to-[#ebd4a6] overflow-hidden shrink-0 shadow-sm">
              <motion.img
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                src={character.face_url || character.image_url}
                alt={character.name_th}
                className="h-full w-full object-cover object-top mix-blend-multiply"
              />
            </div>
            <div className="space-y-1.5">
              <h2 id="char-sheet-title" className="text-xl font-bold text-[#162538] leading-tight">
                {character.name_th}
              </h2>
              <div className="text-xs text-[#726a5d]">{character.name_en}</div>
              <div className="flex flex-wrap gap-1.5">
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                    st.badgeClass
                  )}
                >
                  {st.label}
                </span>
                <span
                  className="inline-flex items-center rounded-full border bg-[#fffcf5] px-2.5 py-0.5 text-[11px] font-bold"
                  style={{ color: f.color, borderColor: f.color }}
                >
                  {f.name_th}
                </span>
              </div>
            </div>
          </div>

          <div className="text-sm font-semibold text-[#a33826]">{character.role_th}</div>

          <div className="rounded-lg border-l-[3px] border-[#ab782e] bg-[#f5e7c6]/60 px-3.5 py-3 text-sm leading-relaxed text-[#162538]">
            {character.summary_th}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#e2d7c4] bg-[#fffcf5] p-3">
              <div className="text-[11px] font-semibold text-[#ab782e] mb-0.5">ค่าหัว (Bounty)</div>
              <div className="text-sm font-bold text-[#162538]">
                {formatBountyTh(character.bounty_num)}
              </div>
              {character.bounty_issuer === 'cross_guild' && (
                <span className="mt-1 inline-flex items-center rounded-full border border-[#a33826]/30 bg-[#a33826]/10 px-2 py-0.5 text-[10px] font-bold text-[#a33826]">
                  ตั้งโดย Cross Guild (ล่าทหารเรือ)
                </span>
              )}
            </div>
            <div className="rounded-xl border border-[#e2d7c4] bg-[#fffcf5] p-3">
              <div className="text-[11px] font-semibold text-[#ab782e] mb-0.5">ผลปีศาจ (Devil Fruit)</div>
              <div className="text-sm font-medium text-[#162538]">{character.devil_fruit_th}</div>
              {character.devil_fruit_type && character.devil_fruit_type !== 'none' && (
                <span
                  className={cn(
                    'mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold',
                    DF_TYPE_META[character.devil_fruit_type]?.cls
                  )}
                >
                  {DF_TYPE_META[character.devil_fruit_type]?.label}
                </span>
              )}
            </div>
            <div className="rounded-xl border border-[#e2d7c4] bg-[#fffcf5] p-3">
              <div className="text-[11px] font-semibold text-[#ab782e] mb-0.5">อายุ / วันเกิด</div>
              <div className="text-sm font-medium text-[#162538]">
                {character.age_th} / {character.birthday_th}
              </div>
            </div>
            <div className="rounded-xl border border-[#e2d7c4] bg-[#fffcf5] p-3">
              <div className="text-[11px] font-semibold text-[#ab782e] mb-0.5">ส่วนสูง / บ้านเกิด</div>
              <div className="text-sm font-medium text-[#162538]">
                {character.height_th} / {character.origin_th}
              </div>
            </div>
          </div>

          {/* Haki & Special Abilities */}
          <div className="rounded-xl border border-[#e2d7c4] bg-[#fffcf5] p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#162538]">
              <Shield className="h-3.5 w-3.5 text-[#ab782e]" />
              ฮาคิที่มี (Haki)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {character.haki && character.haki.length > 0 ? (
                character.haki.map((h) => (
                  <span
                    key={h}
                    className={cn(
                      'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                      HAKI_META[h]?.cls
                    )}
                  >
                    {HAKI_META[h]?.label}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#726a5d]">ไม่มีข้อมูลฮาคิ</span>
              )}
            </div>

            {character.abilities_th && (
              <div className="pt-2 border-t border-[#e2d7c4]">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#162538] mb-1">
                  <Sparkles className="h-3.5 w-3.5 text-[#a33826]" />
                  พลังและความสามารถพิเศษ
                </div>
                <p className="text-xs sm:text-sm text-[#3b4145] leading-relaxed flex items-start gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-[#a33826] shrink-0 mt-0.5" />
                  <span>{character.abilities_th}</span>
                </p>
              </div>
            )}
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#162538] mb-2">
              ความสัมพันธ์ที่เกี่ยวข้อง ({filteredRels.length}{relFilter !== 'all' ? ` / ${rels.length}` : ''})
            </h4>
            {rels.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                <FilterChip active={relFilter === 'all'} onClick={() => setRelFilter('all')}>
                  ทั้งหมด ({rels.length})
                </FilterChip>
                {(Object.keys(REL_META) as RelType[]).map((type) => {
                  const count = relCounts[type] ?? 0
                  if (!count) return null
                  return (
                    <FilterChip
                      key={type}
                      active={relFilter === type}
                      onClick={() => setRelFilter(type)}
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: REL_META[type].color }}
                      />
                      <span>
                        {REL_META[type].label} ({count})
                      </span>
                    </FilterChip>
                  )
                })}
              </div>
            )}
            <div className="space-y-2">
              {filteredRels.length ? (
                filteredRels.map((r, idx) => (
                  <motion.button
                    key={`${r.other.slug}-${idx}`}
                    type="button"
                    whileHover={{ x: 4, borderColor: '#ab782e' }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelectCharacter(r.other.slug)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#e2d7c4] bg-[#fffcf5] px-3 py-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={r.other.face_url || r.other.image_url}
                        alt={r.other.name_th}
                        className="h-8 w-8 rounded-full object-cover bg-[#f5e7c6] mix-blend-multiply shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#162538] truncate">{r.other.name_th}</div>
                        <div className="text-xs text-[#726a5d] truncate">{r.label}</div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 shrink-0 text-[10px] font-semibold text-[#726a5d]">
                      <span className="hidden sm:inline">{REL_META[r.type]?.label}</span>
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: REL_META[r.type]?.color }}
                      />
                    </span>
                  </motion.button>
                ))
              ) : (
                <p className="text-xs text-[#726a5d]">
                  {rels.length ? 'ไม่พบความสัมพันธ์ในประเภทที่เลือก' : 'ไม่มีข้อมูลความสัมพันธ์ที่เชื่อมไว้'}
                </p>
              )}
            </div>
          </div>

          <a
            href={character.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a33826] hover:underline"
          >
            ดูหน้าข้อมูลทางการบน one-piece.com
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </motion.div>
      </SheetContent>
    </Sheet>
  )
}
