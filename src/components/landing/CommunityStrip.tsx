'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Flag from '@/components/landing/Flag'
import { communities } from '@/lib/communities-data'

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

  useEffect(() => {
    setOrdered(shuffled(communities))
  }, [])

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {ordered.map((community) => (
        <Link
          key={community.slug}
          href={`/communities/${community.slug}`}
          className="flex flex-col items-center gap-3 rounded-[14px] border border-[var(--sand-300)] bg-white px-2 pb-[18px] pt-[22px] text-center text-[15px] font-semibold text-[var(--clay)] shadow-xs transition-colors hover:border-[var(--terracotta)]"
        >
          <Flag code={community.flagCode} className="h-8 w-12" />
          {community.name}
        </Link>
      ))}
    </div>
  )
}
