export type FactionId =
  | 'straw_hat'
  | 'yonko'
  | 'marine'
  | 'world_gov'
  | 'revolutionary'
  | 'warlords_supernova'
  | 'allies_kingdoms'

export type CharacterStatus = 'alive' | 'deceased' | 'missing' | 'unknown'
export type RelType = 'crew' | 'family' | 'ally' | 'rival' | 'gov'
export type HakiType = 'conqueror' | 'armament' | 'observation'
export type BountyIssuer = 'marine' | 'cross_guild' | 'none'
export type DevilFruitType =
  | 'paramecia'
  | 'zoan'
  | 'mythical_zoan'
  | 'logia'
  | 'artificial'
  | 'none'

export interface Faction {
  id: FactionId
  name_th: string
  name_en: string
  color: string
  desc_th: string
}

export interface Character {
  slug: string
  official_url: string
  name_jp: string
  name_th: string
  name_en: string
  image_url: string
  face_url: string
  faction: FactionId
  status: CharacterStatus
  role_th: string
  summary_th: string
  bounty_num: number
  bounty_issuer: BountyIssuer
  bounty_jp: string
  devil_fruit_th: string
  devil_fruit_type: DevilFruitType
  haki: HakiType[]
  abilities_th: string
  age_th: string
  birthday_th: string
  height_th: string
  origin_th: string
}

export interface Relationship {
  source: string
  target: string
  type: RelType
  label: string
}

export interface StoryArc {
  order: number
  slug: string
  official_url: string
  title_jp: string
  title_th: string
  saga_th: string
  summary_th: string
  image_url: string
  key_characters: string[]
  joined_crew: string[]
  deaths: string[]
  bounty_milestone: string
  turning_points: string[]
}

export interface OfficialStats {
  synced_at: string
  total_characters: number
  total_anime: number
  total_comics: number
  total_figures: number
  total_news: number
  total_stories: number
}

export interface AtlasData {
  source: string
  official_stats?: OfficialStats
  factions: Record<FactionId, Faction>
  characters: Character[]
  relationships: Relationship[]
  stories: StoryArc[]
}

export const HAKI_META: Record<HakiType, { label: string; short: string; cls: string }> = {
  conqueror: { label: '👑 ฮาคิราชันย์', short: '👑 ราชันย์', cls: 'bg-red-100 text-red-900 border-red-400/60' },
  armament: { label: '🛡️ ฮาคิเกราะ', short: '🛡️ เกราะ', cls: 'bg-slate-200 text-slate-900 border-slate-400/60' },
  observation: { label: '👁️ ฮาคิสังเกต', short: '👁️ สังเกต', cls: 'bg-sky-100 text-sky-900 border-sky-400/60' },
}

export const DF_TYPE_META: Record<DevilFruitType, { label: string; cls: string }> = {
  paramecia: { label: 'สายพารามีเซีย', cls: 'bg-purple-100 text-purple-900 border-purple-400/50' },
  zoan: { label: 'สายโซออน', cls: 'bg-emerald-100 text-emerald-900 border-emerald-400/50' },
  mythical_zoan: { label: 'สายโซออน สัตว์มายา', cls: 'bg-amber-100 text-amber-900 border-amber-500/60' },
  logia: { label: 'สายโลเกีย (ธรรมชาติ)', cls: 'bg-cyan-100 text-cyan-900 border-cyan-400/50' },
  artificial: { label: 'ผลปีศาจเทียม', cls: 'bg-orange-100 text-orange-900 border-orange-400/50' },
  none: { label: 'ไม่มีผลปีศาจ', cls: 'bg-stone-100 text-stone-600 border-stone-300' },
}

export const REL_META: Record<RelType, { label: string; color: string }> = {
  crew: { label: 'กัปตัน/ลูกเรือ', color: '#ef4444' },
  family: { label: 'ครอบครัว/พี่น้อง', color: '#f59e0b' },
  ally: { label: 'พันธมิตร/อาจารย์', color: '#10b981' },
  rival: { label: 'คู่ปรับ/ศัตรู', color: '#ec4899' },
  gov: { label: 'องค์กร/ผู้บังคับบัญชา', color: '#a855f7' },
}

export const STATUS_META: Record<
  CharacterStatus,
  { label: string; badgeClass: string }
> = {
  alive: { label: '🟢 ยังมีชีวิต', badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-400/60' },
  deceased: { label: '⚫ เสียชีวิต', badgeClass: 'bg-slate-200 text-slate-800 border-slate-400/60' },
  missing: { label: '🟡 หายสาบสูญ/หลบซ่อน', badgeClass: 'bg-amber-100 text-amber-900 border-amber-400/60' },
  unknown: { label: '🟣 ไม่ทราบแน่ชัด', badgeClass: 'bg-purple-100 text-purple-900 border-purple-400/60' },
}

export function formatBountyTh(num: number): string {
  if (!num) return 'ไม่มีค่าหัว / ไม่เปิดเผย'
  if (num >= 1_000_000_000) {
    return `฿ ${(num / 1_000_000_000).toFixed(2).replace(/\.00$/, '')} พันล้าน เบรี`
  }
  if (num >= 1_000_000) {
    return `฿ ${(num / 1_000_000).toFixed(0)} ล้าน เบรี`
  }
  return `฿ ${num.toLocaleString()} เบรี`
}
