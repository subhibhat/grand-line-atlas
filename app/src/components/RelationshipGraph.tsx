import React, { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { RotateCcw, Compass, ZoomIn, ZoomOut, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageToolbar } from '@/components/shared/PageToolbar'
import { FilterChip } from '@/components/shared/FilterChip'
import {
  type AtlasData,
  type Character,
  type FactionId,
  type RelType,
  REL_META,
  STATUS_META,
  formatBountyTh,
} from '@/types'
import { cn } from '@/lib/utils'

interface SimNode extends d3.SimulationNodeDatum, Character {
  radius: number
}

interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  type: RelType
  label: string
}

export function RelationshipGraph({
  data,
  onSelectCharacter,
}: {
  data: AtlasData
  onSelectCharacter: (slug: string) => void
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const [activeFaction, setActiveFaction] = useState<'all' | FactionId>('all')
  const [activeRels, setActiveRels] = useState<Set<RelType>>(
    () => new Set(Object.keys(REL_META) as RelType[])
  )
  const [focusedNode, setFocusedNode] = useState<{ name: string; neighbors: number } | null>(null)
  const [tooltip, setTooltip] = useState<{
    x: number
    y: number
    html: React.ReactNode
  } | null>(null)

  const toggleRel = (rel: RelType) => {
    setActiveRels((prev) => {
      const next = new Set(prev)
      if (next.has(rel)) {
        if (next.size > 1) next.delete(rel)
      } else {
        next.add(rel)
      }
      return next
    })
  }

  const resetView = () => {
    setActiveFaction('all')
    setActiveRels(new Set(Object.keys(REL_META) as RelType[]))
    setFocusedNode(null)
    if (svgRef.current && zoomRef.current) {
      d3.select(svgRef.current).transition().duration(300).call(zoomRef.current.transform, d3.zoomIdentity)
    }
  }

  const handleZoom = (factor: number) => {
    if (svgRef.current && zoomRef.current) {
      d3.select(svgRef.current).transition().duration(220).call(zoomRef.current.scaleBy, factor)
    }
  }

  useEffect(() => {
    const stage = stageRef.current
    const svgEl = svgRef.current
    if (!stage || !svgEl) return

    const width = stage.clientWidth || 1100
    const height = stage.clientHeight || 620

    const svg = d3.select(svgEl)
    svg.selectAll('*').remove()
    svg.attr('viewBox', `0 0 ${width} ${height}`)

    const defs = svg.append('defs')
    const gZoom = svg.append('g')

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.25, 3.2])
      .on('zoom', (event) => {
        gZoom.attr('transform', event.transform.toString())
      })
    zoomRef.current = zoom
    svg.call(zoom)

    const nodes: SimNode[] = data.characters
      .filter((c) => activeFaction === 'all' || c.faction === activeFaction)
      .map((c) => ({ ...c, radius: 22 }))

    const nodeIds = new Set(nodes.map((n) => n.slug))
    const links: SimLink[] = data.relationships
      .filter((l) => activeRels.has(l.type) && nodeIds.has(l.source) && nodeIds.has(l.target))
      .map((l) => ({ source: l.source, target: l.target, type: l.type, label: l.label }))

    const degree: Record<string, number> = {}
    links.forEach((l) => {
      const s = String(l.source)
      const t = String(l.target)
      degree[s] = (degree[s] || 0) + 1
      degree[t] = (degree[t] || 0) + 1
    })

    nodes.forEach((n) => {
      const deg = degree[n.slug] || 0
      n.radius = Math.min(34, Math.max(18, 17 + deg * 1.4))
      defs
        .append('clipPath')
        .attr('id', `clip-${n.slug}`)
        .append('circle')
        .attr('r', n.radius - 2.5)
        .attr('cx', 0)
        .attr('cy', 0)
    })

    const simulation = d3
      .forceSimulation<SimNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(links)
          .id((d) => d.slug)
          .distance(115)
          .strength(0.55)
      )
      .force('charge', d3.forceManyBody().strength(-340))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide<SimNode>().radius((d) => d.radius + 14))

    const linkSel = gZoom
      .append('g')
      .attr('stroke-opacity', 0.55)
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', (d) => REL_META[d.type]?.color || '#64748b')
      .attr('stroke-width', 2)
      .on('mouseenter', (event, d) => {
        const rect = stage.getBoundingClientRect()
        const s = d.source as SimNode
        const t = d.target as SimNode
        setTooltip({
          x: event.clientX - rect.left + 12,
          y: event.clientY - rect.top + 12,
          html: (
            <div>
              <div className="font-semibold text-amber-800">{d.label}</div>
              <div className="text-stone-600 text-xs">
                {s.name_th} ↔ {t.name_th}
              </div>
            </div>
          ),
        })
      })
      .on('mousemove', (event) => {
        const rect = stage.getBoundingClientRect()
        setTooltip((prev) =>
          prev
            ? { ...prev, x: event.clientX - rect.left + 12, y: event.clientY - rect.top + 12 }
            : null
        )
      })
      .on('mouseleave', () => setTooltip(null))

    const nodeSel = gZoom
      .append('g')
      .selectAll<SVGGElement, SimNode>('g')
      .data(nodes)
      .join('g')
      .style('cursor', 'pointer')
      .call(
        d3
          .drag<SVGGElement, SimNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart()
            d.fx = d.x
            d.fy = d.y
          })
          .on('drag', (event, d) => {
            d.fx = event.x
            d.fy = event.y
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0)
            d.fx = null
            d.fy = null
          })
      )
      .on('mouseenter', (event, d) => {
        const rect = stage.getBoundingClientRect()
        const f = data.factions[d.faction]
        const st = STATUS_META[d.status]
        setTooltip({
          x: event.clientX - rect.left + 12,
          y: event.clientY - rect.top + 12,
          html: (
            <div className="space-y-0.5">
              <div className="font-bold text-stone-900">
                {d.name_th} <span className="text-stone-500 font-normal">({d.name_en})</span>
              </div>
              <div className="text-xs font-semibold" style={{ color: f?.color }}>
                {f?.name_th} • <span className="text-stone-700">{st.label}</span>
              </div>
              <div className="text-xs font-semibold text-amber-700">
                {formatBountyTh(d.bounty_num)}
                {d.bounty_issuer === 'cross_guild' && (
                  <span className="ml-1 text-red-700">(Cross Guild)</span>
                )}
              </div>
            </div>
          ),
        })
      })
      .on('mousemove', (event) => {
        const rect = stage.getBoundingClientRect()
        setTooltip((prev) =>
          prev
            ? { ...prev, x: event.clientX - rect.left + 12, y: event.clientY - rect.top + 12 }
            : null
        )
      })
      .on('mouseleave', () => setTooltip(null))
      .on('click', (event, d) => {
        event.stopPropagation()
        const connected = new Set<string>([d.slug])
        links.forEach((l) => {
          const s = (l.source as SimNode).slug
          const t = (l.target as SimNode).slug
          if (s === d.slug) connected.add(t)
          if (t === d.slug) connected.add(s)
        })
        setFocusedNode({ name: d.name_th, neighbors: connected.size - 1 })
        nodeSel.attr('opacity', (n) => (connected.has(n.slug) ? 1 : 0.16))
        linkSel
          .attr('stroke-opacity', (l) => {
            const s = (l.source as SimNode).slug
            const t = (l.target as SimNode).slug
            return s === d.slug || t === d.slug ? 0.95 : 0.06
          })
          .attr('stroke-width', (l) => {
            const s = (l.source as SimNode).slug
            const t = (l.target as SimNode).slug
            return s === d.slug || t === d.slug ? 3 : 1.5
          })
        onSelectCharacter(d.slug)
      })

    nodeSel
      .append('circle')
      .attr('r', (d) => d.radius)
      .attr('fill', '#ffffff')
      .attr('stroke', (d) => data.factions[d.faction]?.color || '#d97706')
      .attr('stroke-width', 3)

    nodeSel
      .append('image')
      .attr('href', (d) => d.face_url || d.image_url)
      .attr('x', (d) => -(d.radius - 2.5))
      .attr('y', (d) => -(d.radius - 2.5))
      .attr('width', (d) => (d.radius - 2.5) * 2)
      .attr('height', (d) => (d.radius - 2.5) * 2)
      .attr('preserveAspectRatio', 'xMidYMid slice')
      .attr('clip-path', (d) => `url(#clip-${d.slug})`)

    nodeSel
      .append('text')
      .text((d) => d.name_th.split(' (')[0])
      .attr('y', (d) => d.radius + 14)
      .attr('text-anchor', 'middle')
      .attr('fill', '#1e293b')
      .attr('font-size', '11px')
      .attr('font-weight', '700')
      .style('pointer-events', 'none')
      .style('paint-order', 'stroke')
      .style('stroke', '#ffffff')
      .style('stroke-width', '3px')

    svg.on('click', () => {
      setFocusedNode(null)
      nodeSel.attr('opacity', 1)
      linkSel.attr('stroke-opacity', 0.55).attr('stroke-width', 2)
    })

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect && rect.width > 0 && rect.height > 0) {
        svg.attr('viewBox', `0 0 ${rect.width} ${rect.height}`)
      }
    })
    ro.observe(stage)

    simulation.on('tick', () => {
      linkSel
        .attr('x1', (d) => (d.source as SimNode).x ?? 0)
        .attr('y1', (d) => (d.source as SimNode).y ?? 0)
        .attr('x2', (d) => (d.target as SimNode).x ?? 0)
        .attr('y2', (d) => (d.target as SimNode).y ?? 0)

      nodeSel.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`)
    })

    return () => {
      ro.disconnect()
      simulation.stop()
    }
  }, [data, activeFaction, activeRels, onSelectCharacter])

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      <PageToolbar
        title="แผนที่ความสัมพันธ์ & ขั้วอำนาจ (Grand Line Network)"
        subtitle="สำรวจเครือข่ายความเชื่อมโยงระหว่างตัวละคร องค์กร ครอบครัว และคู่ปรับ"
        rightSlot={
          <Button size="sm" variant="outline" onClick={resetView}>
            <RotateCcw className="h-3.5 w-3.5" />
            รีเซ็ตมุมมอง
          </Button>
        }
      >
        <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <FilterChip active={activeFaction === 'all'} onClick={() => setActiveFaction('all')}>
            ทั้งหมด ({data.characters.length})
          </FilterChip>
          {Object.values(data.factions).map((f) => {
            const count = data.characters.filter((c) => c.faction === f.id).length
            return (
              <FilterChip
                key={f.id}
                active={activeFaction === f.id}
                dotColor={f.color}
                onClick={() => setActiveFaction(f.id)}
              >
                {f.name_th} ({count})
              </FilterChip>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-2 border-t border-border/50 text-[11px] sm:text-xs text-muted-foreground">
          <span className="font-semibold text-stone-700 mr-1">ประเภทเส้น:</span>
          {(Object.entries(REL_META) as [RelType, { label: string; color: string }][]).map(
            ([key, meta]) => {
              const on = activeRels.has(key)
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleRel(key)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 border border-transparent hover:border-border transition-opacity cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    !on && 'opacity-35'
                  )}
                >
                  <span
                    className="h-1 w-3.5 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span>{meta.label}</span>
                </button>
              )
            }
          )}
        </div>
      </PageToolbar>

      <div
        ref={stageRef}
        className="sea-chart-bg relative h-[62vh] min-h-[420px] sm:h-[calc(100vh-205px)] sm:min-h-[540px] w-full overflow-hidden rounded-2xl border-2 border-sky-700/25 shadow-md"
      >
        <div className="pointer-events-none absolute right-3 top-3 sm:right-5 sm:top-5 opacity-25">
          <Compass className="h-14 w-14 sm:h-24 sm:w-24 text-sky-700 animate-[spin_60s_linear_infinite]" strokeWidth={1.2} />
        </div>

        {/* Accessible Zoom & Active Focus Controls */}
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-sky-700/25 bg-white/90 p-0.5 shadow-sm backdrop-blur-xs">
            <button
              type="button"
              onClick={() => handleZoom(1.25)}
              aria-label="ซูมเข้า"
              className="grid h-8 w-8 place-items-center rounded-md text-stone-700 hover:bg-amber-100 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(0.8)}
              aria-label="ซูมออก"
              className="grid h-8 w-8 place-items-center rounded-md text-stone-700 hover:bg-amber-100 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
          </div>

          {focusedNode && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-amber-400 bg-white/95 px-3 py-1.5 text-xs font-semibold text-stone-800 shadow-sm">
              <span>
                โฟกัส: <strong className="text-amber-800">{focusedNode.name}</strong> (เชื่อม {focusedNode.neighbors} คน)
              </span>
              <button
                type="button"
                onClick={resetView}
                aria-label="ล้างการโฟกัส"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-amber-100 text-stone-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <svg ref={svgRef} role="img" aria-label="แผนที่ความสัมพันธ์ตัวละคร One Piece" className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing" />
        {tooltip && (
          <div
            className="pointer-events-none absolute z-30 max-w-[230px] sm:max-w-[260px] rounded-xl border border-amber-400 bg-white/95 px-3 py-2 text-xs shadow-xl backdrop-blur-sm"
            style={{ left: tooltip.x, top: tooltip.y }}
          >
            {tooltip.html}
          </div>
        )}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto sm:bottom-3 sm:left-3 z-20 rounded-lg border border-sky-700/20 bg-white/85 px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-[11px] font-medium text-stone-700 backdrop-blur-sm shadow-sm">
          🧭 ลากโหนดเพื่อจัดวาง • ซูมเข้า-ออกได้ • คลิกตัวละครเพื่อดูประวัติ
        </div>
      </div>
    </div>
  )
}
