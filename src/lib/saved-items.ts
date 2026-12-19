'use client'

import { useCallback, useSyncExternalStore } from 'react'

/**
 * Saved jobs, events and posts, kept in this browser's localStorage.
 * There is no saved-items table yet, so saves are per device rather than per account.
 */
export type SavedKind = 'job' | 'event' | 'post'

const KEY = 'jamii:saved'
const listeners = new Set<() => void>()

function read(): Record<string, true> {
  if (typeof window === 'undefined') return {}
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || '{}')
  } catch {
    return {}
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => e.key === KEY && listener()
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function isSaved(kind: SavedKind, id: string): boolean {
  return Boolean(read()[`${kind}:${id}`])
}

export function setSaved(kind: SavedKind, id: string, saved: boolean) {
  const all = read()
  if (saved) all[`${kind}:${id}`] = true
  else delete all[`${kind}:${id}`]
  window.localStorage.setItem(KEY, JSON.stringify(all))
  listeners.forEach((l) => l())
}

/** Whether an item is saved, plus a toggle. Survives reloads on the same device. */
export function useSaved(kind: SavedKind, id: string): [boolean, () => boolean] {
  const saved = useSyncExternalStore(
    subscribe,
    () => isSaved(kind, id),
    () => false
  )
  const toggle = useCallback(() => {
    const next = !isSaved(kind, id)
    setSaved(kind, id, next)
    return next
  }, [kind, id])
  return [saved, toggle]
}
