import { useState } from 'react'
import { motion } from 'framer-motion'
import { Anchor, Bookmark, Check, ChevronLeft, ChevronRight, ExternalLink, Link2, Skull, Sparkles, TrendingUp } from 'lucide-react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import type { Character, StoryArc } from '@/types'
import { cn } from '@/lib/utils'

export function ArcSheet({
  arc,
  allStories,
  charMap,
  isBookmarked,
  onToggleBookmark,
  open,
  onOpenChange,
  onSelectArc,
  onSelectCharacter,
}: {
  arc: StoryArc | null
  allStories: StoryArc[]
  charMap: Map<string, Character>
  isBookmarked: boolean
  onToggleBookmark: () => void
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectArc: (arc: StoryArc) => void
  onSelectCharacter: (slug: string) => void
}) {
  const [copied, setCopied] = useState(false)

  if (!arc) return null

  const idx = allStories.findIndex((s) => s.slug === arc.slug)
  const prevArc = idx > 0 ? allStories[idx - 1] : null
  const nextArc = idx >= 0 && idx < allStories.length - 1 ? allStories[idx + 1] : null

  const copyLink = () => {
    const url = `${window.location.origin}/#arc-${arc.slug}`
    navigator.clipboard?.writeText(url).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const renderCharList = (slugs: string[], emptyText: string, accent: string) => {
    const chars = slugs.map((s) => charMap.get(s)).filter((c): c is Character => Boolean(c))
    if (!chars.length) {
      return <p className="text-xs text-[#726a5d]">{emptyText}</p>
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {chars.map((c) => (
          <motion.button
            key={c.slug}
            type="button"
            whileHover={{ x: 3, borderColor: '#ab782e' }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelectCharacter(c.slug)}
            className="flex items-center gap-2.5 rounded-xl border border-[#e2d7c4] bg-[#fffcf5] p-2 text-left cursor-pointer"
          >
            <img
              src={c.face_url || c.image_url}
              alt={c.name_th}
              className="h-9 w-9 rounded-full object-cover border bg-[#f5e7c6] mix-blend-multiply"
              style={{ borderColor: accent }}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#162538] truncate">{c.name_th}</div>
              <div className="text-[11px] text-[#726a5d] truncate">{c.role_th}</div>
            </div>
          </motion.button>
        ))}
      </div>
    )
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent aria-labelledby="arc-sheet-title" onClose={() => onOpenChange(false)}>
        <motion.div
          key={arc.slug}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-5 pt-1"
        >
          {/* Prev/Next + Copy Link + Bookmark */}
          <div className="flex flex-wrap items-center gap-2 pr-12">
            <div className="inline-flex items-center rounded-xl border border-[#e2d7c4] bg-[#fffcf5] p-0.5">
              <button
                type="button"
                disabled={!prevArc}
                onClick={() => prevArc && onSelectArc(prevArc)}
                aria-label="ภาคก่อนหน้า"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#162538] hover:bg-[#f5e7c6] disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                ก่อนหน้า
              </button>
              <span className="px-2 text-[11px] font-bold text-[#726a5d]">
                {idx + 1} / {allStories.length}
              </span>
              <button
                type="button"
                disabled={!nextArc}
                onClick={() => nextArc && onSelectArc(nextArc)}
                aria-label="ภาคถัดไป"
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

          <div>
            <Badge className="mb-2">{arc.saga_th}</Badge>
            <h2 id="arc-sheet-title" className="text-xl font-bold text-[#162538]">
              ภาค {arc.order}: {arc.title_th}
            </h2>
          </div>

          <div className="rounded-lg border-l-[3px] border-[#ab782e] bg-[#f5e7c6]/60 px-3.5 py-3 text-sm leading-relaxed text-[#162538]">
            {arc.summary_th}
          </div>

          {arc.bounty_milestone && (
            <div className="rounded-xl border border-[#ab782e]/35 bg-[#fffcf5] p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#ab782e] mb-1">
                <TrendingUp className="h-3.5 w-3.5" />
                ความเคลื่อนไหวค่าหัว / สถานะโลก
              </div>
              <p className="text-sm text-[#162538] font-medium">{arc.bounty_milestone}</p>
            </div>
          )}

          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-800 mb-2">
              <Anchor className="h-4 w-4" />
              ลูกเรือที่ขึ้นเรือในภาคนี้ ({arc.joined_crew.length})
            </div>
            {renderCharList(arc.joined_crew, 'ไม่มีสมาชิกใหม่ขึ้นเรือหมวกฟางในภาคนี้', '#10b981')}
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#a33826] mb-2">
              <Skull className="h-4 w-4" />
              ตัวละครสำคัญที่เสียชีวิต / ปิดฉาก ({arc.deaths.length})
            </div>
            {renderCharList(arc.deaths, 'ไม่มีตัวละครหลักเสียชีวิตในภาคนี้', '#a33826')}
          </div>

          {arc.turning_points.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#162538] mb-2">
                <Sparkles className="h-4 w-4 text-[#ab782e]" />
                จุดเปลี่ยนสำคัญของเรื่อง
              </div>
              <ul className="space-y-1.5 text-sm text-[#3b4145] list-disc pl-5">
                {arc.turning_points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="text-sm font-bold text-[#162538] mb-2">
              ตัวละครเด่นในภาคนี้ ({arc.key_characters.length})
            </div>
            {renderCharList(arc.key_characters, '-', '#ab782e')}
          </div>

          <a
            href={arc.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a33826] hover:underline"
          >
            ดูหน้าภาคนี้บน one-piece.com
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </motion.div>
      </SheetContent>
    </Sheet>
  )
}
