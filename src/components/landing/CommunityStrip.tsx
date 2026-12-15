'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

const communities = [
  { name: 'Nigerian', flag: '🇳🇬', members: '3.1k' },
  { name: 'Kenyan', flag: '🇰🇪', members: '2.4k' },
  { name: 'Caribbean', flag: '🇯🇲', members: '2.8k' },
  { name: 'Ghanaian', flag: '🇬🇭', members: '1.8k' },
  { name: 'Somali', flag: '🇸🇴', members: '1.5k' },
  { name: 'South African', flag: '🇿🇦', members: '1.2k' },
  { name: 'Zimbabwean', flag: '🇿🇼', members: '900' },
  { name: 'Ugandan', flag: '🇺🇬', members: '780' },
  { name: 'Ethiopian', flag: '🇪🇹', members: '640' },
  { name: 'Tanzanian', flag: '🇹🇿', members: '520' },
  { name: 'Sierra Leonean', flag: '🇸🇱', members: '410' },
  { name: 'Congolese', flag: '🇨🇩', members: '380' },
]

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function CommunityStrip() {
  // Shuffle on mount so no single country is always first; SSR renders the
  // default order, then the client reorders after hydration.
  const [ordered, setOrdered] = useState(communities)
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    setOrdered(shuffled(communities))
  }, [])

  // Auto-rotate every 4s, advancing by one position so the strip feels alive.
  useEffect(() => {
    const id = setInterval(() => setOffset((o) => o + 1), 4000)
    return () => clearInterval(id)
  }, [])

  // Rotate the array by offset (mod length) so the first slot cycles.
  const displayed = [...ordered]
  if (displayed.length > 0) {
    const shift = offset % displayed.length
    for (let i = 0; i < shift; i++) displayed.push(displayed.shift()!)
  }
  // Show 8 at a time on desktop, fewer on mobile.
  const visible = displayed.slice(0, 8)

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
      {visible.map((community, i) => (
        <Link
          key={`${community.name}-${i}`}
          href={`/communities/${community.name.toLowerCase()}`}
          className="group flex flex-col items-center p-4 rounded-xl border border-[var(--clay-200)] bg-white hover:border-[var(--terracotta)]/30 hover:shadow-md transition-all duration-200"
        >
          <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">
            {community.flag}
          </span>
          <span className="text-sm font-medium text-[var(--clay)] text-center">
            {community.name}
          </span>
          <span className="text-xs text-[var(--clay-500)] mt-0.5">
            {community.members}
          </span>
        </Link>
      ))}
    </div>
  )
}
