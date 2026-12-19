import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Anchor, ChevronRight, Skull, Sparkles, TrendingUp, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { AtlasData, Character, StoryArc } from '@/types'
import { cn } from '@/lib/utils'

type ArcFilter = 'all' | 'joined' | 'deaths' | 'milestone'
type CardTab = 'chars' | 'joined' | 'deaths' | 'points'

export function StoryTimeline({
  data,
  charMap,
  onSelectCharacter,
  onSelectArc,
}: {
  data: AtlasData
  charMap: Map<string, Character>
  onSelectCharacter: (slug: string) => void
  onSelectArc: (arc: StoryArc) => void
}) {
  const [filter, setFilter] = useState<ArcFilter>('all')
  const [cardTabs, setCardTabs] = useState<Record<string, CardTab>>({})

  const filteredStories = useMemo(() => {
    if (filter === 'joined') return data.stories.filter((s) => s.joined_crew.length > 0)
    if (filter === 'deaths') return data.stories.filter((s) => s.deaths.length > 0)
    if (filter === 'milestone') {
      return data.stories.filter(
        (s) => s.bounty_milestone && !s.bounty_milestone.includes('ไม่มีการปรับ') && !s.bounty_milestone.includes('ยังไม่ปรับ')
      )
    }
    return data.stories
  }, [data.stories, filter])

  const setCardTab = (slug: string, tab: CardTab) => {
    setCardTabs((prev) => ({ ...prev, [slug]: tab }))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-yellow-200">
            บันทึกการเดินเรือ 20 ภาค (Log Pose Timeline: East Blue → Elbaph)
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            เลือกดูได้ทั้งใครขึ้นเรือ ใครเสียชีวิต และจุดเปลี่ยนสำคัญในแต่ละภาค คลิกสลับแท็บในการ์ดหรือกด &ldquo;เจาะลึกภาคนี้&rdquo; ได้เลย
          </p>
        </div>
        <Badge>แสดง {filteredStories.length} / {data.stories.length} ภาค</Badge>
      </div>

      {/* Interactive Arc Filters */}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={filter === 'all' ? 'default' : 'outline'}
          className="rounded-full"
          onClick={() => setFilter('all')}
        >
          ทั้งหมด ({data.stories.length} ภาค)
        </Button>
        <Button
          size="sm"
          variant={filter === 'joined' ? 'default' : 'outline'}
          className="rounded-full"
          onClick={() => setFilter('joined')}
        >
          <Anchor className="h-3.5 w-3.5 text-emerald-400" />
          มีลูกเรือขึ้นเรือ ({data.stories.filter((s) => s.joined_crew.length > 0).length} ภาค)
        </Button>
        <Button
          size="sm"
          variant={filter === 'deaths' ? 'default' : 'outline'}
          className="rounded-full"
          onClick={() => setFilter('deaths')}
        >
          <Skull className="h-3.5 w-3.5 text-rose-400" />
          มีตัวละครเสียชีวิต ({data.stories.filter((s) => s.deaths.length > 0).length} ภาค)
        </Button>
        <Button
          size="sm"
          variant={filter === 'milestone' ? 'default' : 'outline'}
          className="rounded-full"
          onClick={() => setFilter('milestone')}
        >
          <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
          ค่าหัวพุ่ง / จุดเปลี่ยนโลก
        </Button>
      </div>

      <div className="relative flex flex-col gap-5 pl-8 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:rounded-full before:bg-gradient-to-b before:from-red-500 before:via-yellow-400 before:to-purple-500">
        {filteredStories.map((s, idx) => {
          const activeTab: CardTab =
            cardTabs[s.slug] ??
            (filter === 'joined'
              ? 'joined'
              : filter === 'deaths'
              ? 'deaths'
              : filter === 'milestone'
              ? 'points'
              : 'chars')

          const renderChips = (slugs: string[], emptyMsg: string, ringColor?: string) => {
            const chars = slugs.map((slug) => charMap.get(slug)).filter((c): c is Character => Boolean(c))
            if (!chars.length) {
              return <span className="text-xs text-muted-foreground">{emptyMsg}</span>
            }
            return chars.map((c) => (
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
                  className="h-5 w-5 rounded-full object-cover border"
                  style={{ borderColor: ringColor || 'transparent' }}
                />
                <span>{c.name_th.split(' (')[0]}</span>
              </motion.button>
            ))
          }

          return (
            <motion.div
              key={s.slug}
              layout
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.28, delay: Math.min(idx * 0.025, 0.18) }}
            >
              <Card className="relative grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 p-4 bg-gradient-to-br from-[#0f2240]/95 to-[#091529]/95 hover:border-primary/60 transition-colors">
                <span className="absolute -left-[29px] top-5 grid h-6 w-6 place-items-center rounded-full border-2 border-background bg-gradient-to-br from-yellow-300 to-amber-600 text-[11px] font-bold text-stone-950 shadow">
                  {s.order}
                </span>

                <div className="space-y-2">
                  <div className="overflow-hidden rounded-lg border border-primary/30 bg-slate-950">
                    <img
                      src={s.image_url}
                      alt={s.title_th}
                      loading="lazy"
                      className="h-36 w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full justify-between text-xs"
                    onClick={() => onSelectArc(s)}
                  >
                    <span>เจาะลึกภาคนี้</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <Badge>{s.saga_th}</Badge>
                      {s.joined_crew.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <Anchor className="h-3 w-3" />+{s.joined_crew.length} ขึ้นเรือ
                        </span>
                      )}
                      {s.deaths.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
                          <Skull className="h-3 w-3" />
                          {s.deaths.length} เสียชีวิต
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-white mb-1">
                      ภาค {s.order}: {s.title_th}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">{s.summary_th}</p>
                  </div>

                  {/* Interactive Per-Card Tabs */}
                  <div className="rounded-xl border border-border/60 bg-slate-950/45 p-2.5 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5 border-b border-border/40 pb-2">
                      {(
                        [
                          { id: 'chars', label: 'ตัวละครเด่น', icon: Users },
                          { id: 'joined', label: `ขึ้นเรือ (${s.joined_crew.length})`, icon: Anchor },
                          { id: 'deaths', label: `เสียชีวิต (${s.deaths.length})`, icon: Skull },
                          { id: 'points', label: 'จุดเปลี่ยน & ค่าหัว', icon: Sparkles },
                        ] as const
                      ).map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setCardTab(s.slug, id)}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                            activeTab === id
                              ? 'bg-primary text-primary-foreground'
                              : 'text-slate-400 hover:text-white hover:bg-white/5'
                          )}
                        >
                          <Icon className="h-3 w-3" />
                          {label}
                        </button>
                      ))}
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.14 }}
                        className="flex flex-wrap items-center gap-2 min-h-[30px]"
                      >
                        {activeTab === 'chars' && renderChips(s.key_characters, 'ไม่มีข้อมูล')}
                        {activeTab === 'joined' &&
                          renderChips(s.joined_crew, 'ไม่มีสมาชิกใหม่ขึ้นเรือหมวกฟางในภาคนี้', '#10b981')}
                        {activeTab === 'deaths' &&
                          renderChips(s.deaths, 'ไม่มีตัวละครหลักเสียชีวิตในภาคนี้', '#f43f5e')}
                        {activeTab === 'points' && (
                          <div className="space-y-1 text-xs text-slate-200 w-full">
                            {s.bounty_milestone && (
                              <div className="font-semibold text-amber-300">
                                💰 {s.bounty_milestone}
                              </div>
                            )}
                            {s.turning_points.map((pt, i) => (
                              <div key={i} className="text-slate-300">
                                • {pt}
                              </div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </Card>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
