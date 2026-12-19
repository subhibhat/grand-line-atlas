import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Compass, ScrollText, Skull, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RelationshipGraph } from '@/components/RelationshipGraph'
import { StoryTimeline } from '@/components/StoryTimeline'
import { WantedGrid } from '@/components/WantedGrid'
import { CharacterSheet } from '@/components/CharacterSheet'
import { ArcSheet } from '@/components/ArcSheet'
import type { AtlasData, Character, StoryArc } from '@/types'

export function App() {
  const [data, setData] = useState<AtlasData | null>(null)
  const [tab, setTab] = useState('graph')
  const [query, setQuery] = useState('')
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [selectedArc, setSelectedArc] = useState<StoryArc | null>(null)

  useEffect(() => {
    fetch('/data.json')
      .then((r) => r.json())
      .then((d: AtlasData) => setData(d))
  }, [])

  const charMap = useMemo(() => {
    const map = new Map<string, Character>()
    data?.characters.forEach((c) => map.set(c.slug, c))
    return map
  }, [data])

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || !data) return []
    return data.characters
      .filter(
        (c) =>
          c.name_th.toLowerCase().includes(q) ||
          c.name_en.toLowerCase().includes(q) ||
          c.name_jp.toLowerCase().includes(q) ||
          c.role_th.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [data, query])

  if (!data) {
    return (
      <div className="grid min-h-screen place-items-center text-amber-800 font-semibold">
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        >
          กำลังกางแผนที่ Grand Line...
        </motion.div>
      </div>
    )
  }

  const selectedChar = selectedSlug ? charMap.get(selectedSlug) ?? null : null

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b-2 border-amber-500/35 bg-[#fffcf4]/92 backdrop-blur-md shadow-sm">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-2.5 sm:gap-3 px-3 sm:px-5 py-2.5 sm:py-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <motion.div
              whileHover={{ rotate: [-4, 4, -2, 0], scale: 1.06 }}
              transition={{ duration: 0.35 }}
              className="grid h-9 w-9 sm:h-11 sm:w-11 shrink-0 place-items-center rounded-xl border-2 border-amber-500 bg-sky-50 shadow-sm cursor-pointer"
            >
              <svg viewBox="0 0 64 64" className="h-6 w-6 sm:h-7 sm:w-7" fill="none">
                <ellipse cx="32" cy="40" rx="28" ry="8" fill="#facc15" stroke="#78350f" strokeWidth="2.5" />
                <path d="M14 38 C14 20, 50 20, 50 38 Z" fill="#fde047" stroke="#78350f" strokeWidth="2.5" />
                <path d="M15 33 Q32 37 49 33 L50 38 Q32 42 14 38 Z" fill="#dc2626" />
              </svg>
            </motion.div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="wanted-serif text-base sm:text-lg font-extrabold tracking-wider text-amber-950 truncate">
                  GRAND LINE ATLAS
                </h1>
                <span className="rounded bg-destructive px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold tracking-wider text-white shrink-0">
                  ONE PIECE
                </span>
              </div>
              <p className="hidden sm:block text-xs text-muted-foreground">
                คู่มือความสัมพันธ์ สถานะตัวละคร &amp; ไทม์ไลน์ (แปลไทยครบ • ข้อมูลจาก one-piece.com)
              </p>
            </div>
          </div>

          <Tabs value={tab} onValueChange={setTab} className="w-full md:w-auto order-3 md:order-2">
            <TabsList className="w-full md:w-auto grid grid-cols-3 md:inline-flex">
              <TabsTrigger value="graph" className="px-2 sm:px-3.5 text-[11px] sm:text-sm">
                <Compass className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">ความสัมพันธ์</span>
              </TabsTrigger>
              <TabsTrigger value="timeline" className="px-2 sm:px-3.5 text-[11px] sm:text-sm">
                <ScrollText className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">ไทม์ไลน์ 20 ภาค</span>
              </TabsTrigger>
              <TabsTrigger value="characters" className="px-2 sm:px-3.5 text-[11px] sm:text-sm">
                <Skull className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">ใบประกาศจับ</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative w-full sm:w-64 lg:w-72 order-2 md:order-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาตัวละคร (เช่น ลูฟี่, แชงค์ส, อิม)..."
              className="pl-9"
            />
            <AnimatePresence>
              {query.trim() && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 right-0 top-11 z-50 max-h-80 overflow-y-auto rounded-xl border border-border bg-card shadow-2xl"
                >
                  {searchMatches.length ? (
                    searchMatches.map((c) => (
                      <motion.button
                        key={c.slug}
                        type="button"
                        whileHover={{ x: 3, backgroundColor: 'rgba(245, 158, 11, 0.14)' }}
                        onClick={() => {
                          setSelectedSlug(c.slug)
                          setQuery('')
                        }}
                        className="flex w-full items-center gap-2.5 border-b border-border/30 px-3 py-2 text-left cursor-pointer"
                      >
                        <img
                          src={c.face_url || c.image_url}
                          alt={c.name_th}
                          className="h-8 w-8 rounded-full border border-primary/50 object-cover"
                        />
                        <div>
                          <div className="text-sm font-semibold text-foreground">{c.name_th}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {c.name_en} • {c.role_th}
                          </div>
                        </div>
                      </motion.button>
                    ))
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-muted-foreground">
                      ไม่พบตัวละครที่ค้นหา
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1520px] px-3 sm:px-5 py-4 sm:py-5 pb-10 sm:pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {tab === 'graph' && (
              <RelationshipGraph data={data} onSelectCharacter={(slug) => setSelectedSlug(slug)} />
            )}
            {tab === 'timeline' && (
              <StoryTimeline
                data={data}
                charMap={charMap}
                onSelectCharacter={(slug) => setSelectedSlug(slug)}
                onSelectArc={(arc) => setSelectedArc(arc)}
              />
            )}
            {tab === 'characters' && (
              <WantedGrid data={data} onSelectCharacter={(slug) => setSelectedSlug(slug)} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <ArcSheet
        arc={selectedArc}
        charMap={charMap}
        open={Boolean(selectedArc)}
        onOpenChange={(open) => {
          if (!open) setSelectedArc(null)
        }}
        onSelectCharacter={(slug) => {
          setSelectedArc(null)
          setSelectedSlug(slug)
        }}
      />

      <CharacterSheet
        character={selectedChar}
        data={data}
        charMap={charMap}
        open={Boolean(selectedChar)}
        onOpenChange={(open) => {
          if (!open) setSelectedSlug(null)
        }}
        onSelectCharacter={(slug) => setSelectedSlug(slug)}
      />

      {data.official_stats && (
        <footer className="border-t border-border bg-white/60 py-3 px-4 text-center text-[11px] text-muted-foreground">
          ซิงก์ข้อมูลอัตโนมัติจาก <span className="font-semibold text-amber-800">one-piece.com</span> •
          ตัวละครทั้งหมด {data.official_stats.total_characters.toLocaleString()} •
          อนิเมะ {data.official_stats.total_anime.toLocaleString()} ตอน •
          มังงะ {data.official_stats.total_comics.toLocaleString()} เล่ม •
          อัปเดตล่าสุด {new Date(data.official_stats.synced_at).toLocaleDateString('th-TH')}
        </footer>
      )}
    </div>
  )
}

export default App
