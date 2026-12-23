'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { BadgeCheck, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { getVouchStatus, vouchFor } from '@/lib/api/client'

/**
 * "I know them": lets a trusted member vouch for a new member, which unlocks
 * their account. Only shown while the member is still limited.
 */
export default function VouchButton({ memberId, firstName }: { memberId: string; firstName: string }) {
  const [status, setStatus] = useState<{ member_limited: boolean; vouched_by_me: boolean; can_vouch: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    let alive = true
    getVouchStatus(memberId).then(({ data }) => alive && setStatus(data))
    return () => {
      alive = false
    }
  }, [memberId])

  if (!status) return null
  if (status.vouched_by_me) {
    return (
      <span className="inline-flex items-center text-sm text-green-700">
        <BadgeCheck className="h-4 w-4 mr-1" /> You vouched for {firstName}
      </span>
    )
  }
  if (!status.member_limited || !status.can_vouch) return null

  const vouch = async () => {
    setBusy(true)
    const { error } = await vouchFor(memberId)
    setBusy(false)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success(`You vouched for ${firstName}`)
    setStatus({ ...status, vouched_by_me: true, member_limited: false })
  }

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>Only vouch for people you know are part of the diaspora community.</span>
        <Button size="sm" onClick={vouch} disabled={busy} className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
          {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <BadgeCheck className="h-4 w-4 mr-2" />}
          Vouch for {firstName}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
          Cancel
        </Button>
      </div>
    )
  }

  return (
    <Button variant="outline" onClick={() => setConfirming(true)} title="New members are limited until someone who knows them vouches for them">
      <BadgeCheck className="h-4 w-4 mr-2" />
      I know {firstName}, vouch
    </Button>
  )
}
