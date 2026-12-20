import type { Gender } from '@jamii/types'

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'woman', label: 'Woman' },
  { value: 'man', label: 'Man' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'self_described', label: 'I’ll describe it' },
]

/** What other members see, or null when the member hasn't shared it. */
export function genderLabel(gender: Gender | null | undefined, description?: string | null): string | null {
  if (!gender) return null
  if (gender === 'self_described') return description?.trim() || null
  return GENDER_OPTIONS.find((o) => o.value === gender)?.label ?? null
}
