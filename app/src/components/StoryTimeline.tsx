import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Anchor, Bookmark, Compass, Globe, Skull, Sparkles, TrendingUp, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CharacterChip } from '@/components/shared/CharacterChip'
import type { AtlasData, Character, StoryArc } from '@/types'
import { cn } from '@/lib/utils'

type ArcFilter = 'all' | 'joined' | 'deaths' | 'milestone'
type CardTab = 'chars' | 'joined' | 'deaths' | 'points'

export function StoryTimeline({
  data,
  charMap,
  bookmarks,
  bookmarksOnly,
  onToggleBookmark,
  onSelectCharacter,
  onSelectArc,
}: {
  data: AtlasData
  charMap: Map<string, Character>
  bookmarks: Set<string>
  bookmarksOnly: boolean
  onToggleBookmark: (slug: string) => void
  onSelectCharacter: (slug: string) => void
  onSelectArc: (arc: StoryArc) => void
}) {
  const [filter, setFilter] = useState<ArcFilter>('all')
  const [selectedSaga, setSelectedSaga] = useState<string>('all')
  const [cardTabs, setCardTabs] = useState<Record<string, CardTab>>({})

  const sagas = useMemo(() => {
    const counts = new Map<string, number>()
    data.stories.forEach((s) => {
      counts.set(s.saga_th, (counts.get(s.saga_th) || 0) + 1)
    })
    return Array.from(counts.entries())
  }, [data.stories])

  const filteredStories = useMemo(() => {
    return data.stories.filter((s) => {
      if (bookmarksOnly && !bookmarks.has(`arc:${s.slug}`)) return false
      if (selectedSaga !== 'all' && s.saga_th !== selectedSaga) return false
      if (filter === 'joined') return s.joined_crew.length > 0
      if (filter === 'deaths') return s.deaths.length > 0
      if (filter === 'milestone') {
        return Boolean(
          s.bounty_milestone &&
            !s.bounty_milestone.includes('ไม่มีการปรับ') &&
            !s.bounty_milestone.includes('ยังไม่ปรับ')
        )
      }
      return true
    })
  }, [data.stories, filter, selectedSaga, bookmarksOnly, bookmarks])

  const setCardTab = (slug: string, tab: CardTab) => {
    setCardTabs((prev) => ({ ...prev, [slug]: tab }))
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
      {/* Left Sticky Editorial Sidebar (Desktop) + Compact Filter (Mobile) */}
      <aside className="lg:sticky lg:top-20 rounded-2xl border border-[#e2d7c4] bg-[#fffcf5] p-4 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-bold text-[#162538] flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#a33826]" />
            สำรวจตามเหตุการณ์
          </h2>
          <div className="mt-2.5 flex flex-wrap lg:flex-col gap-1">
            {[
              { id: 'all' as const, label: 'ทุกภาคเนื้อเรื่อง', count: data.stories.length, icon: Globe },
              {
                id: 'joined' as const,
                label: 'มีลูกเรือขึ้นเรือ',
                count: data.stories.filter((s) => s.joined_crew.length > 0).length,
                icon: Anchor,
              },
              {
                id: 'deaths' as const,
                label: 'มีตัวละครเสียชีวิต',
                count: data.stories.filter((s) => s.deaths.length > 0).length,
                icon: Skull,
              },
              {
                id: 'milestone' as const,
                label: 'ค่าหัวพุ่ง / จุดเปลี่ยน',
                count: data.stories.filter(
                  (s) =>
                    s.bounty_milestone &&
                    !s.bounty_milestone.includes('ไม่มีการปรับ') &&
                    !s.bounty_milestone.includes('ยังไม่ปรับ')
                ).length,
                icon: TrendingUp,
              },
            ].map(({ id, label, count, icon: Icon }) => {
              const active = filter === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer text-left',
                    active
                      ? 'bg-[#a33826] text-[#fffcf5]'
                      : 'text-[#3b4145] hover:bg-[#f5e7c6]/60 hover:text-[#162538]'
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{label}</span>
                  </span>
                  <span
                    className={cn(
                      'text-[11px] font-bold',
                      active ? 'text-[#ffdfa0]' : 'text-[#726a5d]'
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="hidden lg:block pt-3 border-t border-[#e2d7c4]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#726a5d] mb-2">
            แบ่งตาม Saga
          </h3>
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => setSelectedSaga('all')}
              className={cn(
                'flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer text-left',
                selectedSaga === 'all'
                  ? 'bg-[#f5e7c6] font-bold text-[#7a4e15]'
                  : 'text-[#3b4145] hover:bg-[#f7f1e4]'
              )}
            >
              <span>ทุก Saga</span>
              <span className="text-[11px] text-[#726a5d]">{data.stories.length}</span>
            </button>
            {sagas.map(([saga, count]) => (
              <button
                key={saga}
                type="button"
                onClick={() => setSelectedSaga(saga)}
                className={cn(
                  'flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer text-left',
                  selectedSaga === saga
                    ? 'bg-[#f5e7c6] font-bold text-[#7a4e15]'
                    : 'text-[#3b4145] hover:bg-[#f7f1e4]'
                )}
              >
                <span className="truncate">{saga}</span>
                <span className="text-[11px] text-[#726a5d] shrink-0">{count}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Timeline Feed */}
      <div className="space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-xl font-bold text-[#162538]">
              บันทึกการเดินเรือ 20 ภาค (Log Pose Timeline)
            </h2>
            <p className="text-xs text-[#726a5d]">
              คลิกที่การ์ดเพื่อเปิดหน้าต่างเจาะลึก หรือกดไอคอนบุ๊กมาร์กเพื่อบันทึกไว้อ่านทีหลัง
            </p>
          </div>
          <Badge>แสดง {filteredStories.length} / {data.stories.length} ภาค</Badge>
        </div>

        {filteredStories.length === 0 ? (
          <div className="rounded-2xl border border-[#e2d7c4] bg-[#fffcf5] p-10 text-center space-y-3">
            <p className="text-sm font-medium text-[#3b4145]">ไม่พบภาคที่ตรงกับเงื่อนไข</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setFilter('all')
                setSelectedSaga('all')
              }}
            >
              แสดงทุกภาค
            </Button>
          </div>
        ) : (
          <div className="flex flex-col">
            {filteredStories.map((s, idx) => {
              const isFirst = idx === 0
              const isLast = idx === filteredStories.length - 1
              const isSaved = bookmarks.has(`arc:${s.slug}`)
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
                  return <span className="text-xs text-[#726a5d]">{emptyMsg}</span>
                }
                return chars.map((c) => (
                  <CharacterChip
                    key={c.slug}
                    character={c}
                    ringColor={ringColor}
                    onClick={onSelectCharacter}
                  />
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
                  {/* Vertical Brass Gold Rail + Crimson Log Pose Node */}
                  <div className="relative flex w-8 sm:w-10 shrink-0 justify-center">
                    {!(isFirst && isLast) && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute left-1/2 -translate-x-1/2 w-[2.5px] rounded-full bg-gradient-to-b from-[#ab782e] via-[#a33826] to-[#ab782e]/60',
                          isFirst ? 'top-6 bottom-0' : isLast ? 'top-0 h-7' : 'top-0 bottom-0'
                        )}
                      />
                    )}
                    <span className="relative z-10 mt-4 grid h-7 w-7 sm:h-8 sm:w-8 shrink-0 place-items-center rounded-full border-2 border-[#fffcf5] bg-[#a33826] text-[11px] sm:text-xs font-bold text-white shadow-sm">
                      {s.order}
                    </span>
                  </div>

                  {/* Clean Editorial Card */}
                  <div className={cn('flex-1 min-w-0', !isLast && 'pb-4')}>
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
                      className="editorial-card flex flex-col justify-between gap-3.5 p-4 sm:p-5 hover:border-[#ab782e] hover:shadow-md transition-all cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-ring"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="mb-1.5 flex flex-wrap items-center gap-2">
                            <Badge>{s.saga_th}</Badge>
                            {s.joined_crew.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                                <Anchor className="h-3 w-3" />+{s.joined_crew.length} ขึ้นเรือ
                              </span>
                            )}
                            {s.deaths.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#a33826]/30 bg-[#a33826]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#a33826]">
                                <Skull className="h-3 w-3" />
                                {s.deaths.length} เสียชีวิต
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg font-bold text-[#162538] mb-1">
                            ภาค {s.order}: {s.title_th}
                          </h3>
                          <p className="text-sm text-[#3b4145] leading-relaxed">{s.summary_th}</p>
                        </div>

                        <button
                          type="button"
                          aria-label={isSaved ? 'เอาออกจากบุ๊กมาร์ก' : 'บันทึกบุ๊กมาร์ก'}
                          aria-pressed={isSaved}
                          onClick={(e) => {
                            e.stopPropagation()
                            onToggleBookmark(s.slug)
                          }}
                          className={cn(
                            'grid h-9 w-9 shrink-0 place-items-center rounded-xl border transition-colors cursor-pointer',
                            isSaved
                              ? 'border-[#a33826] bg-[#a33826] text-white'
                              : 'border-[#e2d7c4] bg-[#f7f1e4] text-[#726a5d] hover:border-[#ab782e] hover:text-[#162538]'
                          )}
                        >
                          <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                        </button>
                      </div>

                      {/* Interactive Per-Card Tabs */}
                      <div className="rounded-xl border border-[#e2d7c4] bg-[#f7f1e4]/70 p-2.5 sm:p-3 space-y-2.5">
                        <div className="flex flex-wrap gap-1.5 border-b border-[#dccfb9] pb-2">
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
                                  ? 'bg-[#a33826] text-[#fffcf5] shadow-2xs'
                                  : 'text-[#726a5d] hover:text-[#162538] hover:bg-[#f5e7c6]/60'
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
                              renderChips(s.deaths, 'ไม่มีตัวละครหลักเสียชีวิตในภาคนี้', '#a33826')}
                            {activeTab === 'points' && (
                              <div className="space-y-1 text-xs text-[#3b4145] w-full">
                                {s.bounty_milestone && (
                                  <div className="font-bold text-[#a33826]">
                                    💰 {s.bounty_milestone}
                                  </div>
                                )}
                                {s.turning_points.map((pt, i) => (
                                  <div key={i}>• {pt}</div>
                                ))}
                              </div>
                            )}
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </Card>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
