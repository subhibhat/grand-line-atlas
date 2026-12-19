import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Anchor, Skull, Sparkles, TrendingUp, Users } from 'lucide-react'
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
        (s) =>
          s.bounty_milestone &&
          !s.bounty_milestone.includes('ไม่มีการปรับ') &&
          !s.bounty_milestone.includes('ยังไม่ปรับ')
      )
    }
    return data.stories
  }, [data.stories, filter])

  const setCardTab = (slug: string, tab: CardTab) => {
    setCardTabs((prev) => ({ ...prev, [slug]: tab }))
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header & Filter Wrapper */}
      <div className="rounded-2xl border border-border bg-white/75 p-4 sm:p-5 shadow-xs backdrop-blur-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-amber-950">
              บันทึกการเดินเรือ 20 ภาค (Log Pose Timeline)
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              ดูสรุปเหตุการณ์ ใครขึ้นเรือ ใครเสียชีวิต และจุดเปลี่ยนสำคัญในแต่ละภาค คลิกที่การ์ดเพื่อเจาะลึกได้เลย
            </p>
          </div>
          <Badge className="shrink-0">
            แสดง {filteredStories.length} / {data.stories.length} ภาค
          </Badge>
        </div>

        <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <Button
            size="sm"
            variant={filter === 'all' ? 'default' : 'outline'}
            className="rounded-full shrink-0"
            onClick={() => setFilter('all')}
          >
            ทั้งหมด ({data.stories.length} ภาค)
          </Button>
          <Button
            size="sm"
            variant={filter === 'joined' ? 'default' : 'outline'}
            className="rounded-full shrink-0"
            onClick={() => setFilter('joined')}
          >
            <Anchor className="h-3.5 w-3.5 text-emerald-600" />
            มีลูกเรือขึ้นเรือ ({data.stories.filter((s) => s.joined_crew.length > 0).length} ภาค)
          </Button>
          <Button
            size="sm"
            variant={filter === 'deaths' ? 'default' : 'outline'}
            className="rounded-full shrink-0"
            onClick={() => setFilter('deaths')}
          >
            <Skull className="h-3.5 w-3.5 text-rose-600" />
            มีตัวละครเสียชีวิต ({data.stories.filter((s) => s.deaths.length > 0).length} ภาค)
          </Button>
          <Button
            size="sm"
            variant={filter === 'milestone' ? 'default' : 'outline'}
            className="rounded-full shrink-0"
            onClick={() => setFilter('milestone')}
          >
            <TrendingUp className="h-3.5 w-3.5 text-amber-600" />
            ค่าหัวพุ่ง / จุดเปลี่ยนโลก
          </Button>
        </div>
      </div>

      {/* Precision-Aligned Timeline Track + Cards */}
      <div className="flex flex-col">
        {filteredStories.map((s, idx) => {
          const isFirst = idx === 0
          const isLast = idx === filteredStories.length - 1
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
            const chars = slugs
              .map((slug) => charMap.get(slug))
              .filter((c): c is Character => Boolean(c))
            if (!chars.length) {
              return <span className="text-xs text-muted-foreground">{emptyMsg}</span>
            }
            return chars.map((c) => (
              <motion.button
                key={c.slug}
                type="button"
                whileHover={{ scale: 1.06, y: -1 }}
                whileTap={{ scale: 0.95 }}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectCharacter(c.slug)
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/20 bg-white py-1 pl-1 pr-3 text-xs font-medium text-stone-800 hover:border-amber-500 hover:bg-amber-50 transition-colors cursor-pointer shadow-2xs"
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
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.02, 0.16) }}
              className="flex items-stretch gap-3 sm:gap-5"
            >
              {/* Left Rail Column */}
              <div className="relative flex w-8 sm:w-10 shrink-0 justify-center">
                {!(isFirst && isLast) && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute left-1/2 -translate-x-1/2 w-[3px] rounded-full bg-gradient-to-b from-amber-400 via-red-400 to-sky-500',
                      isFirst ? 'top-6 bottom-0' : isLast ? 'top-0 h-7' : 'top-0 bottom-0'
                    )}
                  />
                )}
                <span className="relative z-10 mt-4 grid h-7 w-7 sm:h-8 sm:w-8 shrink-0 place-items-center rounded-full border-2 border-white bg-gradient-to-br from-amber-400 to-amber-600 text-[11px] sm:text-xs font-extrabold text-white shadow-md">
                  {s.order}
                </span>
              </div>

              {/* Right Card Column */}
              <div className={cn('flex-1 min-w-0', !isLast && 'pb-5')}>
                <Card
                  role="button"
                  tabIndex={0}
                  aria-label={`เจาะลึกภาค ${s.order}: ${s.title_th}`}
                  onClick={() => onSelectArc(s)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectArc(s)
                    }
                  }}
                  className="logbook-card grid grid-cols-1 md:grid-cols-[230px_1fr] gap-4 sm:gap-5 p-4 sm:p-5 hover:border-amber-500/80 hover:shadow-md transition-all cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-ring"
                >
                  <div className="overflow-hidden rounded-xl border border-amber-700/25 bg-amber-50 self-start">
                    <img
                      src={s.image_url}
                      alt={s.title_th}
                      loading="lazy"
                      className="h-44 md:h-40 w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </div>

                  <div className="flex flex-col justify-between gap-3 min-w-0">
                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <Badge>{s.saga_th}</Badge>
                        {s.joined_crew.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                            <Anchor className="h-3 w-3" />+{s.joined_crew.length} ขึ้นเรือ
                          </span>
                        )}
                        {s.deaths.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-900">
                            <Skull className="h-3 w-3" />
                            {s.deaths.length} เสียชีวิต
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-stone-900 mb-1">
                        ภาค {s.order}: {s.title_th}
                      </h3>
                      <p className="text-sm text-stone-700 leading-relaxed">{s.summary_th}</p>
                    </div>

                    {/* Interactive Per-Card Tabs */}
                    <div className="rounded-xl border border-amber-700/20 bg-amber-50/65 p-2.5 sm:p-3 space-y-2.5">
                      <div className="flex flex-wrap gap-1.5 border-b border-amber-700/15 pb-2">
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
                            onClick={(e) => {
                              e.stopPropagation()
                              setCardTab(s.slug, id)
                            }}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                              activeTab === id
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'text-stone-600 hover:text-stone-900 hover:bg-amber-200/40'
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
                            <div className="space-y-1 text-xs text-stone-700 w-full">
                              {s.bounty_milestone && (
                                <div className="font-bold text-amber-800">
                                  💰 {s.bounty_milestone}
                                </div>
                              )}
                              {s.turning_points.map((pt, i) => (
                                <div key={i} className="text-stone-700">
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
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
