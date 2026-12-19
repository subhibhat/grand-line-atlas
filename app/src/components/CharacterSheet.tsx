import { motion } from 'framer-motion'
import { ExternalLink } from 'lucide-react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import {
  type AtlasData,
  type Character,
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
      <SheetContent onClose={() => onOpenChange(false)}>
        <motion.div
          key={character.slug}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="space-y-5 pt-1"
        >
          <div className="flex items-center gap-4">
            <motion.img
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              src={character.image_url}
              alt={character.name_th}
              className="h-24 w-24 rounded-2xl border-2 border-primary object-cover bg-slate-950 shrink-0 shadow-lg"
            />
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-white leading-tight">{character.name_th}</h2>
              <div className="text-xs text-slate-400">{character.name_en}</div>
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
                  className="inline-flex items-center rounded-full border bg-slate-950/90 px-2.5 py-0.5 text-[11px] font-bold"
                  style={{ color: f.color, borderColor: f.color }}
                >
                  {f.name_th}
                </span>
              </div>
            </div>
          </div>

          <div className="text-sm font-semibold text-amber-300">{character.role_th}</div>

          <div className="rounded-lg border-l-[3px] border-primary bg-primary/10 px-3.5 py-3 text-sm leading-relaxed text-slate-100">
            {character.summary_th}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-border bg-card p-3">
              <div className="text-[11px] text-yellow-300 mb-0.5">ค่าหัว (Bounty)</div>
              <div className="text-sm font-semibold text-white">
                {formatBountyTh(character.bounty_num)}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <div className="text-[11px] text-yellow-300 mb-0.5">ผลปีศาจ (Devil Fruit)</div>
              <div className="text-sm font-medium text-white">{character.devil_fruit_th}</div>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <div className="text-[11px] text-yellow-300 mb-0.5">อายุ / วันเกิด</div>
              <div className="text-sm font-medium text-white">
                {character.age_th} / {character.birthday_th}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <div className="text-[11px] text-yellow-300 mb-0.5">ส่วนสูง / บ้านเกิด</div>
              <div className="text-sm font-medium text-white">
                {character.height_th} / {character.origin_th}
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-yellow-200 mb-2.5">
              ความสัมพันธ์ที่เกี่ยวข้อง ({rels.length})
            </h4>
            <div className="space-y-2">
              {rels.length ? (
                rels.map((r, idx) => (
                  <motion.button
                    key={`${r.other.slug}-${idx}`}
                    type="button"
                    whileHover={{ x: 4, borderColor: '#eab308' }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelectCharacter(r.other.slug)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/90 px-3 py-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={r.other.face_url || r.other.image_url}
                        alt={r.other.name_th}
                        className="h-8 w-8 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-sm font-semibold text-white">{r.other.name_th}</div>
                        <div className="text-xs text-muted-foreground">{r.label}</div>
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
