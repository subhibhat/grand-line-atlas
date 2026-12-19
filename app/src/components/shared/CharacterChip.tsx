import { motion } from 'framer-motion'
import type { Character } from '@/types'

export function CharacterChip({
  character,
  ringColor,
  onClick,
}: {
  character: Character
  ringColor?: string
  onClick: (slug: string) => void
}) {
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.04, y: -1 }}
      whileTap={{ scale: 0.96 }}
      onClick={(e) => {
        e.stopPropagation()
        onClick(character.slug)
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-white pl-1 pr-3 text-xs font-medium text-stone-800 hover:border-amber-500 hover:bg-amber-50 transition-colors cursor-pointer shadow-2xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <img
        src={character.face_url || character.image_url}
        alt={character.name_th}
        className="h-6 w-6 rounded-full object-cover border"
        style={{ borderColor: ringColor || 'rgba(180, 120, 40, 0.3)' }}
      />
      <span>{character.name_th.split(' (')[0]}</span>
    </motion.button>
  )
}
