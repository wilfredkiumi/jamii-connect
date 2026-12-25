'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { shareCode, type ShareableInvite } from '@/lib/invitations-client'
import { Copy, Share2, Users, MessageCircle, Check, Mail } from 'lucide-react'

interface InviteData {
  invitations: ShareableInvite[]
  stats: { claimed: number; pending: number; total: number }
}

export default function InviteCard() {
  const [data, setData] = useState<InviteData | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [origin, setOrigin] = useState('')
  const [email, setEmail] = useState('')
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [showNote, setShowNote] = useState(false)

  useEffect(() => {
    setOrigin(window.location.origin)
    loadInvite()
  }, [])

  const loadInvite = async () => {
    try {
      const res = await fetch('/api/invitations')
      if (res.ok) {
        const json = await res.json()
        setData(json)
      }
    } catch {
      // ignore — card just won't show an invite code
    } finally {
      setLoading(false)
    }
  }

  const ensureInvite = async () => {
    setCreating(true)
    try {
      const res = await fetch('/api/invitations', { method: 'POST' })
      if (!res.ok) throw new Error('Could not create invite')
      const json = await res.json()
      setData((prev) => ({
        invitations: [json.invitation, ...(prev?.invitations || [])],
        stats: prev?.stats ?? { claimed: 0, pending: 0, total: 0 },
      }))
      toast.success('Your invite link is ready')
    } catch {
      toast.error('Could not create invite link')
    } finally {
      setCreating(false)
    }
  }

  const activeCode = shareCode(data?.invitations)
  const inviteUrl = activeCode ? `${origin}/invite/${activeCode}` : ''
  const inviteText = `Join me on Join Jamii — the home for the African & Caribbean diaspora. ${inviteUrl}`

  const copyLink = async () => {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      toast.success('Invite link copied')
    } catch {
      toast.error('Could not copy link')
    }
  }

  const shareWhatsApp = () => {
    if (!inviteUrl) return
    const url = `https://wa.me/?text=${encodeURIComponent(inviteText)}`
    window.open(url, '_blank')
  }

  const sendEmailInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || sending) return
    setSending(true)
    try {
      const res = await fetch('/api/invitations/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), note: note.trim() || undefined }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Could not send the invite')
      toast.success(`Invite sent to ${email.trim()}`)
      setEmail('')
      setNote('')
      setShowNote(false)
      setData((prev) =>
        prev ? { ...prev, stats: { ...prev.stats, pending: prev.stats.pending + 1, total: prev.stats.total + 1 } } : prev
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send the invite')
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <Card className="border-[var(--clay-200)]">
        <CardContent className="py-6 text-sm text-muted-foreground">Loading invite…</CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-[var(--clay-200)] bg-gradient-to-br from-[var(--clay-50)] to-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-[var(--clay)]">
          <Users className="h-5 w-5 text-[var(--terracotta)]" />
          Invite your people
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Join Jamii grows through invitations. Share your link with friends, family, and WhatsApp groups —
          everyone who joins through it is credited to you.
        </p>

        {activeCode ? (
          <>
            <div className="flex gap-2">
              <Input
                readOnly
                value={inviteUrl}
                className="font-mono text-sm border-[var(--clay-200)]"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <Button
                onClick={copyLink}
                size="icon"
                variant="outline"
                className="border-[var(--clay-200)] hover:bg-[var(--clay-100)]"
                title="Copy link"
                aria-label={copied ? 'Link copied' : 'Copy link'}
              >
                {copied ? <Check className="h-4 w-4 text-[var(--forest)]" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                onClick={shareWhatsApp}
                className="flex-1 bg-[#25D366] hover:bg-[#1da851] text-white"
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                Share on WhatsApp
              </Button>
              <Button
                onClick={copyLink}
                variant="outline"
                className="flex-1 border-[var(--clay-200)] text-[var(--clay-800)] hover:bg-[var(--clay-100)]"
              >
                <Share2 className="mr-2 h-4 w-4" />
                Copy link
              </Button>
            </div>

            <form onSubmit={sendEmailInvite} className="space-y-2 pt-2 border-t border-[var(--clay-200)]">
              <label htmlFor="invite-email" className="text-sm font-medium text-[var(--clay-800)] flex items-center gap-2 pt-3">
                <Mail className="h-4 w-4 text-[var(--terracotta)]" /> Or invite someone by email
              </label>
              <div className="flex gap-2">
                <Input
                  id="invite-email"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  placeholder="friend@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="border-[var(--clay-200)]"
                />
                <Button
                  type="submit"
                  disabled={sending || !email.trim()}
                  className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
                >
                  {sending ? 'Sending…' : 'Send'}
                </Button>
              </div>
              {showNote ? (
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 300))}
                  rows={2}
                  maxLength={300}
                  placeholder="Add a personal note (optional)"
                  aria-label="Personal note"
                  className="w-full rounded-md border border-[var(--clay-200)] bg-white px-3 py-2 text-sm"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setShowNote(true)}
                  className="text-xs text-[var(--terracotta)] hover:underline"
                >
                  Add a personal note
                </button>
              )}
            </form>

            {data?.stats && (
              <div className="flex gap-4 pt-2 text-xs text-muted-foreground">
                <span><strong className="text-[var(--clay)]">{data.stats.claimed}</strong> joined</span>
                <span><strong className="text-[var(--clay)]">{data.stats.pending}</strong> pending</span>
              </div>
            )}
          </>
        ) : (
          <Button onClick={ensureInvite} disabled={creating} className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
            {creating ? 'Creating…' : 'Create my invite link'}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
