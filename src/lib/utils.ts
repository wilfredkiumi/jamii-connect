import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** "full-time" → "Full-time". For enum values shown as labels. */
export function sentenceCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
