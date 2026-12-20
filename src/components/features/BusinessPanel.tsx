'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, ExternalLink, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { topicLabel } from '@/lib/business/config'

interface PublicBusiness {
  profile_id: string
  company_name: string
  website: string
  domain: string
  category: string
  description: string | null
}

function websiteHref(website: string) {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`
}

/**
 * Shown on an approved business's profile: who they are, their verified
 * domain, and "Request info", which shares only what the member chooses.
 */
export default function BusinessPanel({ profileId, signedIn, isOwn }: { profileId: string; signedIn: boolean; isOwn: boolean }) {
  const [business, setBusiness] = useState<PublicBusiness | null>(null)
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [sharePhone, setSharePhone] = useState(false)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let alive = true
    fetch(`/api/businesses/${profileId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => alive && setBusiness(b))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [profileId])

  if (!business) return null

  const send = async () => {
    setSending(true)
    const res = await fetch(`/api/businesses/${profileId}/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: message.trim(), share_phone: sharePhone }),
    })
    setSending(false)
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      toast.error(body.error || 'Couldn’t send your enquiry')
      return
    }
    toast.success(`Sent to ${business.company_name}`)
    setMessage('')
    setOpen(false)
  }

  return (
    <div className="mt-5 rounded-lg border border-[var(--gold)] bg-[var(--clay-50)] p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Building2 className="h-4 w-4 text-[var(--gold)]" />
        <span className="font-semibold">{business.company_name}</span>
        <span className="text-muted-foreground">· {topicLabel(business.category)}</span>
      </div>
      <p className="text-xs text-muted-foreground">
        Verified business: their team confirmed an email on{' '}
        <a href={websiteHref(business.website)} target="_blank" rel="noopener noreferrer nofollow" className="underline inline-flex items-center gap-1">
          {business.domain} <ExternalLink className="h-3 w-3" />
        </a>
        . Join Jamii never shares your details unless you send an enquiry.
      </p>
      {business.description && <p className="text-sm whitespace-pre-wrap">{business.description}</p>}
      {!isOwn &&
        (signedIn ? (
          <Button size="sm" onClick={() => setOpen(true)} className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
            <Send className="h-4 w-4 mr-2" /> Request info
          </Button>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link href={`/login?callbackUrl=${encodeURIComponent(`/profile/${profileId}`)}`}>Sign in to request info</Link>
          </Button>
        ))}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ask {business.company_name}</DialogTitle>
            <DialogDescription>
              They’ll get your message and your email address so they can reply. Nothing else from your profile is shared.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
            rows={5}
            placeholder="What would you like to know?"
            aria-label="Your message"
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={sharePhone} onChange={(e) => setSharePhone(e.target.checked)} className="accent-[var(--terracotta)]" />
            Also share my verified mobile number
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={send} disabled={sending || message.trim().length < 10} className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
              {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
              Send enquiry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
