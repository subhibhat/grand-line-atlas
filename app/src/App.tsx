import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { AlertTriangle, Compass, RefreshCw, ScrollText, Search, Skull } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RelationshipGraph } from '@/components/RelationshipGraph'
import { StoryTimeline } from '@/components/StoryTimeline'
import { WantedGrid } from '@/components/WantedGrid'
import { CharacterSheet } from '@/components/CharacterSheet'
import { ArcSheet } from '@/components/ArcSheet'
import type { AtlasData, Character, StoryArc } from '@/types'
import { cn } from '@/lib/utils'

export function App() {
  const [data, setData] = useState<AtlasData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState('graph')
  const [query, setQuery] = useState('')
  const [activeMatchIdx, setActiveMatchIdx] = useState(-1)
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [selectedArc, setSelectedArc] = useState<StoryArc | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const loadData = useCallback(() => {
    setError(null)
    fetch('/data.json')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((d: AtlasData) => setData(d))
      .catch(() => setError('ไม่สามารถโหลดข้อมูลแผนที่ Grand Line ได้ กรุณาลองใหม่อีกครั้ง'))
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Keyboard shortcut '/' to focus global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)
      ) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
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

  useEffect(() => {
    setActiveMatchIdx(-1)
  }, [query])

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!query.trim()) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveMatchIdx((prev) => (prev + 1) % Math.max(1, searchMatches.length))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveMatchIdx((prev) =>
        prev <= 0 ? Math.max(0, searchMatches.length - 1) : prev - 1
      )
    } else if (e.key === 'Enter' && activeMatchIdx >= 0 && searchMatches[activeMatchIdx]) {
      e.preventDefault()
      setSelectedSlug(searchMatches[activeMatchIdx].slug)
      setQuery('')
    } else if (e.key === 'Escape') {
      setQuery('')
      searchRef.current?.blur()
    }
  }

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <div className="max-w-md rounded-2xl border border-rose-300 bg-white p-6 text-center shadow-lg space-y-4">
          <AlertTriangle className="mx-auto h-10 w-10 text-rose-600" />
          <h2 className="text-lg font-bold text-stone-900">เกิดข้อผิดพลาดในการโหลดข้อมูล</h2>
          <p className="text-sm text-stone-600">{error}</p>
          <Button onClick={loadData}>
            <RefreshCw className="h-4 w-4" />
            ลองใหม่อีกครั้ง
          </Button>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <div className="w-full max-w-md space-y-3 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-200/70 animate-pulse" />
          <div className="text-amber-900 font-semibold">กำลังกางแผนที่ Grand Line...</div>
          <div className="h-2 w-48 mx-auto rounded-full bg-amber-200/60 overflow-hidden">
            <div className="h-full w-1/2 bg-amber-500 animate-pulse rounded-full" />
          </div>
        </div>
      </div>
    )
  }

  const selectedChar = selectedSlug ? charMap.get(selectedSlug) ?? null : null
  const isSearchOpen = Boolean(query.trim())

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
        >
          ข้ามไปยังเนื้อหาหลัก
        </a>

        <header className="sticky top-0 z-40 border-b border-border bg-[#fffdf7]/95 backdrop-blur-md shadow-xs">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-3 md:py-0 md:h-16 flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-6">
            {/* Brand + Mobile Search Row */}
            <div className="flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <motion.div
                  whileHover={{ rotate: [-4, 4, -2, 0], scale: 1.05 }}
                  transition={{ duration: 0.3 }}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-400/70 bg-amber-50 shadow-2xs cursor-pointer"
                >
                  <svg viewBox="0 0 64 64" className="h-6 w-6" fill="none" aria-hidden="true">
                    <ellipse cx="32" cy="40" rx="28" ry="8" fill="#facc15" stroke="#78350f" strokeWidth="2.5" />
                    <path d="M14 38 C14 20, 50 20, 50 38 Z" fill="#fde047" stroke="#78350f" strokeWidth="2.5" />
                    <path d="M15 33 Q32 37 49 33 L50 38 Q32 42 14 38 Z" fill="#dc2626" />
                  </svg>
                </motion.div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="wanted-serif text-base sm:text-lg font-black tracking-wide text-amber-950 truncate">
                      GRAND LINE ATLAS
                    </h1>
                    <span className="rounded-md bg-destructive px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white shrink-0">
                      ONE PIECE
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Center Navigation */}
            <Tabs value={tab} onValueChange={setTab} className="w-full md:w-auto flex justify-center">
              <TabsList className="w-full md:w-auto grid grid-cols-3 md:inline-flex">
                <TabsTrigger value="graph" className="px-2 sm:px-4 text-[11px] sm:text-sm">
                  <Compass className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span className="truncate">ความสัมพันธ์</span>
                </TabsTrigger>
                <TabsTrigger value="timeline" className="px-2 sm:px-4 text-[11px] sm:text-sm">
                  <ScrollText className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span className="truncate">ไทม์ไลน์ 20 ภาค</span>
                </TabsTrigger>
                <TabsTrigger value="characters" className="px-2 sm:px-4 text-[11px] sm:text-sm">
                  <Skull className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span className="truncate">ใบประกาศจับ</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Right Search Combobox */}
            <div className="relative w-full md:w-64 lg:w-72 shrink-0">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                ref={searchRef}
                type="search"
                role="combobox"
                aria-label="ค้นหาตัวละคร"
                aria-expanded={isSearchOpen}
                aria-controls="global-search-listbox"
                aria-autocomplete="list"
                aria-activedescendant={
                  activeMatchIdx >= 0 && searchMatches[activeMatchIdx]
                    ? `search-opt-${searchMatches[activeMatchIdx].slug}`
                    : undefined
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="ค้นหาตัวละคร... (กด /)"
                className="pl-9 pr-8"
              />
              {!query && (
                <kbd className="pointer-events-none absolute right-2.5 top-2.5 hidden sm:inline-flex h-5 items-center rounded border border-border bg-amber-50 px-1.5 text-[10px] font-bold text-amber-800">
                  /
                </kbd>
              )}
              <AnimatePresence>
                {isSearchOpen && (
                  <motion.div
                    id="global-search-listbox"
                    role="listbox"
                    aria-label="ผลการค้นหาตัวละคร"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute left-0 right-0 top-11 z-50 max-h-80 overflow-y-auto rounded-xl border border-border bg-card shadow-2xl"
                  >
                    {searchMatches.length ? (
                      searchMatches.map((c, idx) => (
                        <button
                          key={c.slug}
                          id={`search-opt-${c.slug}`}
                          role="option"
                          aria-selected={idx === activeMatchIdx}
                          type="button"
                          onClick={() => {
                            setSelectedSlug(c.slug)
                            setQuery('')
                          }}
                          className={cn(
                            'flex w-full items-center gap-2.5 border-b border-border/30 px-3 py-2 text-left cursor-pointer transition-colors',
                            idx === activeMatchIdx ? 'bg-amber-100' : 'hover:bg-amber-50'
                          )}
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
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-3 text-xs text-muted-foreground text-center">
                        ไม่พบตัวละครที่ค้นหา ลองพิมพ์ชื่อภาษาไทยหรืออังกฤษ
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-5 sm:py-6 pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              role="tabpanel"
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
          <footer className="border-t border-border bg-white/70 py-3 px-4 text-center text-[11px] text-muted-foreground">
            ซิงก์ข้อมูลอัตโนมัติจาก <span className="font-semibold text-amber-800">one-piece.com</span> •
            ตัวละครทั้งหมด {data.official_stats.total_characters.toLocaleString()} •
            อนิเมะ {data.official_stats.total_anime.toLocaleString()} ตอน •
            มังงะ {data.official_stats.total_comics.toLocaleString()} เล่ม •
            อัปเดตล่าสุด {new Date(data.official_stats.synced_at).toLocaleDateString('th-TH')}
          </footer>
        )}
      </div>
    </MotionConfig>
  )
}

export default App
