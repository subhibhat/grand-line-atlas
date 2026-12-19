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
  bounty_jp: string
  devil_fruit_th: string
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

export interface AtlasData {
  source: string
  factions: Record<FactionId, Faction>
  characters: Character[]
  relationships: Relationship[]
  stories: StoryArc[]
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
  alive: { label: '🟢 ยังมีชีวิต', badgeClass: 'bg-emerald-950/90 text-emerald-300 border-emerald-600/40' },
  deceased: { label: '⚫ เสียชีวิต', badgeClass: 'bg-slate-800 text-slate-300 border-slate-600/50' },
  missing: { label: '🟡 หายสาบสูญ/หลบซ่อน', badgeClass: 'bg-amber-950/90 text-amber-300 border-amber-600/40' },
  unknown: { label: '🟣 ไม่ทราบแน่ชัด', badgeClass: 'bg-purple-950/90 text-purple-300 border-purple-600/40' },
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
