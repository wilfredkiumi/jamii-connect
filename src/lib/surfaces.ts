/**
 * The brand colours as backgrounds, each with a text colour that stays readable on it.
 * Sections keep one colour everywhere: people brown, jobs terracotta, events gold,
 * services forest, forums and quieter panels sand.
 */
export const surfaces = {
  brown: 'bg-[var(--brown)] text-white',
  terracotta: 'bg-[var(--terracotta)] text-white',
  gold: 'bg-[var(--gold-bright)] text-[var(--clay)]',
  forest: 'bg-[var(--forest)] text-white',
  sand: 'bg-[var(--sand)] text-[var(--clay)]',
} as const

export type Surface = keyof typeof surfaces
