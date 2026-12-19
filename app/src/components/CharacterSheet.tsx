import { motion } from 'framer-motion'
import { ExternalLink, Flame, Shield, Sparkles } from 'lucide-react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import {
  type AtlasData,
  type Character,
  DF_TYPE_META,
  HAKI_META,
  REL_META,
  STATUS_META,
  formatBountyTh,
} from '@/types'
import { cn } from '@/lib/utils'

export function CharacterSheet({
  character,
  data,
  charMap,
  open,
  onOpenChange,
  onSelectCharacter,
}: {
  character: Character | null
  data: AtlasData
  charMap: Map<string, Character>
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectCharacter: (slug: string) => void
}) {
  if (!character) return null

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
          <div className="flex items-center gap-4">
            <div className="h-24 w-24 rounded-2xl border-2 border-amber-500 bg-gradient-to-b from-[#f5e7c8] to-[#ebd4a6] overflow-hidden shrink-0 shadow-sm">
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
              <h2 id="char-sheet-title" className="text-xl font-bold text-stone-900 leading-tight">{character.name_th}</h2>
              <div className="text-xs text-stone-500">{character.name_en}</div>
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
                  className="inline-flex items-center rounded-full border bg-white px-2.5 py-0.5 text-[11px] font-bold"
                  style={{ color: f.color, borderColor: f.color }}
                >
                  {f.name_th}
                </span>
              </div>
            </div>
          </div>

          <div className="text-sm font-semibold text-amber-800">{character.role_th}</div>

          <div className="rounded-lg border-l-[3px] border-amber-500 bg-amber-100/70 px-3.5 py-3 text-sm leading-relaxed text-stone-800">
            {character.summary_th}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-border bg-white/90 p-3 shadow-2xs">
              <div className="text-[11px] font-semibold text-amber-700 mb-0.5">ค่าหัว (Bounty)</div>
              <div className="text-sm font-bold text-stone-900">
                {formatBountyTh(character.bounty_num)}
              </div>
              {character.bounty_issuer === 'cross_guild' && (
                <span className="mt-1 inline-flex items-center rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-900">
                  ตั้งโดย Cross Guild (ล่าทหารเรือ)
                </span>
              )}
            </div>
            <div className="rounded-xl border border-border bg-white/90 p-3 shadow-2xs">
              <div className="text-[11px] font-semibold text-amber-700 mb-0.5">ผลปีศาจ (Devil Fruit)</div>
              <div className="text-sm font-medium text-stone-900">{character.devil_fruit_th}</div>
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
            <div className="rounded-xl border border-border bg-white/90 p-3 shadow-2xs">
              <div className="text-[11px] font-semibold text-amber-700 mb-0.5">อายุ / วันเกิด</div>
              <div className="text-sm font-medium text-stone-900">
                {character.age_th} / {character.birthday_th}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-white/90 p-3 shadow-2xs">
              <div className="text-[11px] font-semibold text-amber-700 mb-0.5">ส่วนสูง / บ้านเกิด</div>
              <div className="text-sm font-medium text-stone-900">
                {character.height_th} / {character.origin_th}
              </div>
            </div>
          </div>

          {/* Haki & Special Abilities */}
          <div className="rounded-xl border border-amber-500/30 bg-white/90 p-3.5 space-y-2.5 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
              <Shield className="h-3.5 w-3.5" />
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
                <span className="text-xs text-stone-500">ไม่มีข้อมูลฮาคิ</span>
              )}
            </div>

            {character.abilities_th && (
              <div className="pt-1 border-t border-amber-500/15">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 mb-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  พลังและความสามารถพิเศษ
                </div>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed flex items-start gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-orange-500 shrink-0 mt-0.5" />
                  <span>{character.abilities_th}</span>
                </p>
              </div>
            )}
          </div>

          <div>
            <h4 className="text-sm font-bold text-amber-900 mb-2.5">
              ความสัมพันธ์ที่เกี่ยวข้อง ({rels.length})
            </h4>
            <div className="space-y-2">
              {rels.length ? (
                rels.map((r, idx) => (
                  <motion.button
                    key={`${r.other.slug}-${idx}`}
                    type="button"
                    whileHover={{ x: 4, borderColor: '#d97706' }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelectCharacter(r.other.slug)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-white/85 px-3 py-2 text-left transition-colors cursor-pointer shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={r.other.face_url || r.other.image_url}
                        alt={r.other.name_th}
                        className="h-8 w-8 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-sm font-semibold text-stone-900">{r.other.name_th}</div>
                        <div className="text-xs text-stone-600">{r.label}</div>
                      </div>
                    </div>
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: REL_META[r.type]?.color }}
                    />
                  </motion.button>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">ไม่มีข้อมูลความสัมพันธ์ที่เชื่อมไว้</p>
              )}
            </div>
          </div>

          <a
            href={character.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            ดูหน้าข้อมูลทางการบน one-piece.com
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </motion.div>
      </SheetContent>
    </Sheet>
  )
}
