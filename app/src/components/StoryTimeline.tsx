import { motion } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type { AtlasData, Character } from '@/types'

export function StoryTimeline({
  data,
  charMap,
  onSelectCharacter,
}: {
  data: AtlasData
  charMap: Map<string, Character>
  onSelectCharacter: (slug: string) => void
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-yellow-200">
            บันทึกการเดินเรือ 20 ภาค (Log Pose Timeline: East Blue → Elbaph)
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            สรุปเรื่องราวทั้งหมดตั้งแต่ตอนแรกจนถึงภาคล่าสุด สำหรับคนที่ยังไม่เคยตามอ่านมาก่อน คลิกตัวละครในแต่ละภาคเพื่อดูรายละเอียดได้ทันที
          </p>
        </div>
        <Badge>ทั้งหมด {data.stories.length} ภาค (ข้อมูลจาก one-piece.com)</Badge>
      </div>

      <div className="relative flex flex-col gap-5 pl-8 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:rounded-full before:bg-gradient-to-b before:from-red-500 before:via-yellow-400 before:to-purple-500">
        {data.stories.map((s, idx) => (
          <motion.div
            key={s.slug}
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.2) }}
          >
            <Card className="relative grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 p-4 bg-gradient-to-br from-[#0f2240]/95 to-[#091529]/95 hover:border-primary/60 transition-colors">
              <span className="absolute -left-[29px] top-5 grid h-6 w-6 place-items-center rounded-full border-2 border-background bg-gradient-to-br from-yellow-300 to-amber-600 text-[11px] font-bold text-stone-950 shadow">
                {s.order}
              </span>

              <div className="overflow-hidden rounded-lg border border-primary/30 bg-slate-950">
                <img
                  src={s.image_url}
                  alt={s.title_th}
                  loading="lazy"
                  className="h-36 w-full object-cover transition-transform duration-300 hover:scale-105"
                />
              </div>

              <div className="flex flex-col justify-between gap-3">
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <Badge>{s.saga_th}</Badge>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1.5">
                    ภาค {s.order}: {s.title_th}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{s.summary_th}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(s.key_characters || [])
                    .map((slug) => charMap.get(slug))
                    .filter((c): c is Character => Boolean(c))
                    .map((c) => (
                      <motion.button
                        key={c.slug}
                        type="button"
                        whileHover={{ scale: 1.06, y: -1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => onSelectCharacter(c.slug)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/5 py-1 pl-1 pr-3 text-xs text-slate-100 hover:border-primary hover:bg-primary/15 transition-colors cursor-pointer"
                      >
                        <img
                          src={c.face_url || c.image_url}
                          alt={c.name_th}
                          className="h-5 w-5 rounded-full object-cover"
                        />
                        <span>{c.name_th.split(' (')[0]}</span>
                      </motion.button>
                    ))}
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
