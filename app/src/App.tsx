import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import {
  AlertTriangle,
  Bookmark,
  Compass,
  RefreshCw,
  ScrollText,
  Search,
  Skull,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RelationshipGraph } from '@/components/RelationshipGraph'
import { StoryTimeline } from '@/components/StoryTimeline'
import { WantedGrid } from '@/components/WantedGrid'
import { CharacterSheet } from '@/components/CharacterSheet'
import { ArcSheet } from '@/components/ArcSheet'
import type { AtlasData, Character, StoryArc } from '@/types'
import { cn } from '@/lib/utils'

const BOOKMARK_KEY = 'grandline_atlas_bookmarks_v1'

export function App() {
  const [data, setData] = useState<AtlasData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState('graph')
  const [query, setQuery] = useState('')
  const [activeMatchIdx, setActiveMatchIdx] = useState(-1)
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [selectedArc, setSelectedArc] = useState<StoryArc | null>(null)
  const [bookmarksOnly, setBookmarksOnly] = useState(false)
  const [bookmarks, setBookmarks] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY)
      return raw ? new Set(JSON.parse(raw)) : new Set()
    } catch {
      return new Set()
    }
  })
  const searchRef = useRef<HTMLInputElement>(null)

  const toggleBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      try {
        localStorage.setItem(BOOKMARK_KEY, JSON.stringify(Array.from(next)))
      } catch {
        // ignore storage quota errors
      }
      return next
    })
  }, [])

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

  // Deep-link hash support (#char-luffy, #arc-marineford)
  useEffect(() => {
    if (!data) return
    const applyHash = () => {
      const h = window.location.hash
      if (h.startsWith('#char-')) {
        const slug = h.slice(6)
        if (data.characters.some((c) => c.slug === slug)) {
          setSelectedArc(null)
          setSelectedSlug(slug)
        }
      } else if (h.startsWith('#arc-')) {
        const slug = h.slice(5)
        const arc = data.stories.find((s) => s.slug === slug)
        if (arc) {
          setSelectedSlug(null)
          setSelectedArc(arc)
          setTab('timeline')
        }
      }
    }
    applyHash()
    window.addEventListener('hashchange', applyHash)
    return () => window.removeEventListener('hashchange', applyHash)
  }, [data])

  const openCharacter = useCallback((slug: string) => {
    setSelectedArc(null)
    setSelectedSlug(slug)
    window.history.replaceState(null, '', `#char-${slug}`)
  }, [])

  const openArc = useCallback((arc: StoryArc) => {
    setSelectedSlug(null)
    setSelectedArc(arc)
    window.history.replaceState(null, '', `#arc-${arc.slug}`)
  }, [])

  const closeSheets = useCallback(() => {
    setSelectedSlug(null)
    setSelectedArc(null)
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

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
      openCharacter(searchMatches[activeMatchIdx].slug)
      setQuery('')
    } else if (e.key === 'Escape') {
      setQuery('')
      searchRef.current?.blur()
    }
  }

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <div className="max-w-md rounded-2xl border border-[#e2d7c4] bg-[#fffcf5] p-6 text-center shadow-lg space-y-4">
          <AlertTriangle className="mx-auto h-10 w-10 text-[#a33826]" />
          <h2 className="text-lg font-bold text-[#162538]">เกิดข้อผิดพลาดในการโหลดข้อมูล</h2>
          <p className="text-sm text-[#726a5d]">{error}</p>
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
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#f5e7c6] animate-pulse" />
          <div className="text-[#162538] font-semibold">กำลังกางแผนที่ Grand Line...</div>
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
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#a33826] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
        >
          ข้ามไปยังเนื้อหาหลัก
        </a>

        {/* Deep Sea Navy Editorial Header */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b1b2a]/95 text-white backdrop-blur-md shadow-md">
          <div className="mx-auto max-w-[1280px] px-3 sm:px-6 py-2.5 lg:py-0 lg:h-16 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 lg:gap-4">
            {/* Brand Home Link */}
            <a
              href="/"
              aria-label="กลับหน้าหลัก Grand Line Atlas"
              onClick={(e) => {
                e.preventDefault()
                setTab('graph')
                setBookmarksOnly(false)
                setQuery('')
                closeSheets()
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              className="group flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#ffdfa0] shrink-0"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#12273c] border border-[#ab782e]/50 text-[#ffdfa0] transition-transform group-hover:scale-105 group-hover:border-[#ffdfa0]">
                <Compass className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-pirate text-xl sm:text-2xl tracking-wide text-[#ffdfa0] leading-none group-hover:text-white transition-colors">
                  Grand Line Atlas
                </h1>
                <span className="text-[10px] tracking-wider text-slate-300 uppercase">
                  One Piece Explorer
                </span>
              </div>
            </a>

            {/* Mobile/Tablet Bookmark Pill (shown < lg) */}
            <button
              type="button"
              onClick={() => {
                setBookmarksOnly((b) => !b)
                if (tab === 'graph') setTab('timeline')
              }}
              aria-pressed={bookmarksOnly}
              className={cn(
                'lg:hidden inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer shrink-0',
                bookmarksOnly
                  ? 'border-[#a33826] bg-[#a33826] text-white'
                  : 'border-white/15 bg-[#12273c] text-slate-200'
              )}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>บุ๊กมาร์ก</span>
              <span className="rounded-full bg-[#ffdfa0] px-1.5 text-[10px] font-bold text-[#0b1b2a]">
                {bookmarks.size}
              </span>
            </button>

            {/* Center Navigation (full row below < lg, centered inline >= lg) */}
            <Tabs value={tab} onValueChange={setTab} className="w-full lg:w-auto order-3 lg:order-2 flex justify-center">
              <TabsList className="w-full lg:w-auto grid grid-cols-3 lg:inline-flex">
                <TabsTrigger value="graph" className="px-2 sm:px-3">
                  <Compass className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">ความสัมพันธ์</span>
                </TabsTrigger>
                <TabsTrigger value="timeline" className="px-2 sm:px-3">
                  <ScrollText className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">ไทม์ไลน์ 20 ภาค</span>
                </TabsTrigger>
                <TabsTrigger value="characters" className="px-2 sm:px-3">
                  <Skull className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">ใบประกาศจับ</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Right: Bookmark Toggle (lg+) + Search Combobox */}
            <div className="flex items-center gap-2 w-full sm:w-auto lg:w-auto order-2 lg:order-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setBookmarksOnly((b) => !b)
                  if (tab === 'graph') setTab('timeline')
                }}
                aria-pressed={bookmarksOnly}
                className={cn(
                  'hidden lg:inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer shrink-0',
                  bookmarksOnly
                    ? 'border-[#a33826] bg-[#a33826] text-white'
                    : 'border-white/15 bg-[#12273c] text-slate-200 hover:border-[#ffdfa0]/50'
                )}
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>บุ๊กมาร์ก</span>
                {bookmarks.size > 0 && (
                  <span className="rounded-full bg-[#ffdfa0] px-1.5 py-0.2 text-[10px] font-bold text-[#0b1b2a]">
                    {bookmarks.size}
                  </span>
                )}
              </button>

              <div className="relative w-full sm:w-56 lg:w-52 xl:w-64">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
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
                  className="h-9 w-full rounded-xl border border-white/15 bg-[#12273c] pl-9 pr-8 text-xs sm:text-sm text-white placeholder:text-slate-400 outline-none focus:border-[#ffdfa0] focus:ring-1 focus:ring-[#ffdfa0]"
                />
                {!query && (
                  <kbd className="pointer-events-none absolute right-2.5 top-2 hidden sm:inline-flex h-5 items-center rounded border border-white/15 bg-[#0b1b2a] px-1.5 text-[10px] font-bold text-[#ffdfa0]">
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
                      className="absolute left-0 right-0 top-11 z-50 max-h-80 overflow-y-auto rounded-xl border border-[#e2d7c4] bg-[#fffcf5] text-[#162538] shadow-2xl"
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
                              openCharacter(c.slug)
                              setQuery('')
                            }}
                            className={cn(
                              'flex w-full items-center gap-2.5 border-b border-[#e2d7c4]/60 px-3 py-2 text-left cursor-pointer transition-colors',
                              idx === activeMatchIdx ? 'bg-[#f5e7c6]' : 'hover:bg-[#f7f1e4]'
                            )}
                          >
                            <img
                              src={c.face_url || c.image_url}
                              alt={c.name_th}
                              className="h-8 w-8 rounded-full border border-[#ab782e]/50 object-cover bg-[#f5e7c6] mix-blend-multiply"
                            />
                            <div>
                              <div className="text-sm font-semibold text-[#162538]">{c.name_th}</div>
                              <div className="text-[11px] text-[#726a5d]">
                                {c.name_en} • {c.role_th}
                              </div>
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="px-3 py-3 text-xs text-[#726a5d] text-center">
                          ไม่พบตัวละครที่ค้นหา
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        {/* Painterly Nautical Hero Banner */}
        <section className="relative overflow-hidden bg-[#0b1b2a] text-white border-b border-[#ab782e]/40">
          <div className="absolute inset-0">
            <img
              src="/assets/hero-grandline.jpg"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-right opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0b1b2a] via-[#0b1b2a]/85 to-[#0b1b2a]/20" />
          </div>

          <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 py-7 sm:py-10">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-xl sm:rounded-full border border-[#ab782e]/50 bg-[#12273c]/85 px-3 py-1 text-[10.5px] sm:text-[11px] font-semibold text-[#ffdfa0]">
                <span>คู่มือสำหรับผู้เริ่มต้น</span>
                <span aria-hidden="true">•</span>
                <span>ข้อมูลทางการจาก one-piece.com</span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
                แผนที่ <span className="text-[#ffdfa0]">แกรนด์ไลน์</span> &amp; ตัวละครวันพีซ
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-xl">
                สำรวจเครือข่ายความสัมพันธ์ สถานะล่าสุด ค่าหัว พลังฮาคิ ผลปีศาจ และไทม์ไลน์ 20 ภาคแบบเรียงลำดับเข้าใจง่ายในที่เดียว
              </p>
            </div>
          </div>
        </section>

        <main id="main-content" className="flex-1 mx-auto w-full max-w-[1280px] px-4 sm:px-6 py-6 pb-14">
          {bookmarksOnly && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#a33826]/30 bg-[#f5e7c6]/70 px-4 py-2.5 text-xs font-semibold text-[#162538]">
              <span>🔖 กำลังแสดงเฉพาะรายการที่บุ๊กมาร์กไว้ ({bookmarks.size} รายการ)</span>
              <button
                type="button"
                onClick={() => setBookmarksOnly(false)}
                className="text-[#a33826] hover:underline cursor-pointer"
              >
                ล้างตัวกรองบุ๊กมาร์ก
              </button>
            </div>
          )}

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
                <RelationshipGraph data={data} onSelectCharacter={openCharacter} />
              )}
              {tab === 'timeline' && (
                <StoryTimeline
                  data={data}
                  charMap={charMap}
                  bookmarks={bookmarks}
                  bookmarksOnly={bookmarksOnly}
                  onToggleBookmark={(slug) => toggleBookmark(`arc:${slug}`)}
                  onSelectCharacter={openCharacter}
                  onSelectArc={openArc}
                />
              )}
              {tab === 'characters' && (
                <WantedGrid
                  data={data}
                  bookmarks={bookmarks}
                  bookmarksOnly={bookmarksOnly}
                  onToggleBookmark={(slug) => toggleBookmark(`char:${slug}`)}
                  onSelectCharacter={openCharacter}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <ArcSheet
          arc={selectedArc}
          allStories={data.stories}
          charMap={charMap}
          isBookmarked={selectedArc ? bookmarks.has(`arc:${selectedArc.slug}`) : false}
          onToggleBookmark={() => selectedArc && toggleBookmark(`arc:${selectedArc.slug}`)}
          open={Boolean(selectedArc)}
          onOpenChange={(open) => {
            if (!open) closeSheets()
          }}
          onSelectArc={openArc}
          onSelectCharacter={openCharacter}
        />

        <CharacterSheet
          character={selectedChar}
          allCharacters={data.characters}
          data={data}
          charMap={charMap}
          isBookmarked={selectedChar ? bookmarks.has(`char:${selectedChar.slug}`) : false}
          onToggleBookmark={() => selectedChar && toggleBookmark(`char:${selectedChar.slug}`)}
          open={Boolean(selectedChar)}
          onOpenChange={(open) => {
            if (!open) closeSheets()
          }}
          onSelectCharacter={openCharacter}
        />

        {data.official_stats && (
          <footer className="border-t border-[#e2d7c4] bg-[#0b1b2a] text-slate-300 py-4 px-4 text-center text-[11px]">
            ซิงก์ข้อมูลอัตโนมัติจาก <span className="font-semibold text-[#ffdfa0]">one-piece.com</span> •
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
