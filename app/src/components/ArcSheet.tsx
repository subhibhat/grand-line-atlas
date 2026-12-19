import { motion } from 'framer-motion'
import { Anchor, ExternalLink, Skull, Sparkles, TrendingUp } from 'lucide-react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import type { Character, StoryArc } from '@/types'

export function ArcSheet({
  arc,
  charMap,
  open,
  onOpenChange,
  onSelectCharacter,
}: {
  arc: StoryArc | null
  charMap: Map<string, Character>
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectCharacter: (slug: string) => void
}) {
  if (!arc) return null

  const renderCharList = (slugs: string[], emptyText: string, accent: string) => {
    const chars = slugs.map((s) => charMap.get(s)).filter((c): c is Character => Boolean(c))
    if (!chars.length) {
      return <p className="text-xs text-muted-foreground">{emptyText}</p>
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {chars.map((c) => (
          <motion.button
            key={c.slug}
            type="button"
            whileHover={{ x: 3, borderColor: '#eab308' }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelectCharacter(c.slug)}
            className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-card/90 p-2 text-left cursor-pointer"
          >
            <img
              src={c.face_url || c.image_url}
              alt={c.name_th}
              className="h-9 w-9 rounded-full object-cover border"
              style={{ borderColor: accent }}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{c.name_th}</div>
              <div className="text-[11px] text-muted-foreground truncate">{c.role_th}</div>
            </div>
          </motion.button>
        ))}
      </div>
    )
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent onClose={() => onOpenChange(false)}>
        <motion.div
          key={arc.slug}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-5 pt-1"
        >
          <img
            src={arc.image_url}
            alt={arc.title_th}
            className="h-44 w-full rounded-xl border border-primary/40 object-cover bg-slate-950"
          />

          <div>
            <Badge className="mb-2">{arc.saga_th}</Badge>
            <h2 className="text-xl font-bold text-white">
              ภาค {arc.order}: {arc.title_th}
            </h2>
          </div>

          <div className="rounded-lg border-l-[3px] border-primary bg-primary/10 px-3.5 py-3 text-sm leading-relaxed text-slate-100">
            {arc.summary_th}
          </div>

          {arc.bounty_milestone && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-1">
                <TrendingUp className="h-3.5 w-3.5" />
                ความเคลื่อนไหวค่าหัว / สถานะโลก
              </div>
              <p className="text-sm text-amber-100">{arc.bounty_milestone}</p>
            </div>
          )}

          <div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-emerald-300 mb-2">
              <Anchor className="h-4 w-4" />
              ลูกเรือที่ขึ้นเรือในภาคนี้ ({arc.joined_crew.length})
            </div>
            {renderCharList(arc.joined_crew, 'ไม่มีสมาชิกใหม่ขึ้นเรือหมวกฟางในภาคนี้', '#10b981')}
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-rose-300 mb-2">
              <Skull className="h-4 w-4" />
              ตัวละครสำคัญที่เสียชีวิต / ปิดฉาก ({arc.deaths.length})
            </div>
            {renderCharList(arc.deaths, 'ไม่มีตัวละครหลักเสียชีวิตในภาคนี้', '#f43f5e')}
          </div>

          {arc.turning_points.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-yellow-200 mb-2">
                <Sparkles className="h-4 w-4" />
                จุดเปลี่ยนสำคัญของเรื่อง
              </div>
              <ul className="space-y-1.5 text-sm text-slate-200 list-disc pl-5">
                {arc.turning_points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="text-sm font-semibold text-slate-200 mb-2">
              ตัวละครเด่นในภาคนี้ ({arc.key_characters.length})
            </div>
            {renderCharList(arc.key_characters, '-', '#eab308')}
          </div>

          <a
            href={arc.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            ดูหน้าภาคนี้บน one-piece.com
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </motion.div>
      </SheetContent>
    </Sheet>
  )
}
