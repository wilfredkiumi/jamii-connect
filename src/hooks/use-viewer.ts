'use client'

import { useEffect, useState } from 'react'

export interface Viewer {
  id: string
  is_admin: boolean
}

// One request per page load, shared by every card that asks.
let viewerPromise: Promise<Viewer | null> | null = null

export function loadViewer(): Promise<Viewer | null> {
  if (!viewerPromise) {
    viewerPromise = fetch('/api/profile', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => (p?.id ? { id: p.id as string, is_admin: Boolean(p.is_admin) } : null))
      .catch(() => null)
  }
  return viewerPromise
}

/** The signed-in member (id and moderator flag), or null when signed out. */
export function useViewer(): Viewer | null {
  const [viewer, setViewer] = useState<Viewer | null>(null)
  useEffect(() => {
    let alive = true
    loadViewer().then((v) => alive && setViewer(v))
    return () => {
      alive = false
    }
  }, [])
  return viewer
}

/**
 * Like useViewer, but also says whether the check has finished, so pages can
 * tell "signed out" apart from "still loading" and avoid flashing sign-up prompts.
 */
export function useViewerState(): { viewer: Viewer | null; loaded: boolean } {
  const [state, setState] = useState<{ viewer: Viewer | null; loaded: boolean }>({ viewer: null, loaded: false })
  useEffect(() => {
    let alive = true
    loadViewer().then((v) => alive && setState({ viewer: v, loaded: true }))
    return () => {
      alive = false
    }
  }, [])
  return state
}
