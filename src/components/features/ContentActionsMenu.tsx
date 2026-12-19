'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Flag, Loader2, MoreHorizontal, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { useViewer } from '@/hooks/use-viewer'

export type ReportableType = 'post' | 'job' | 'event' | 'service' | 'forum_topic' | 'forum_post' | 'profile' | 'photo'

const REASONS = [
  { value: 'spam', label: 'Spam' },
  { value: 'scam', label: 'Scam or fraud' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'hate', label: 'Hate speech' },
  { value: 'illegal', label: 'Illegal content' },
  { value: 'misleading', label: 'False or misleading' },
  { value: 'other', label: 'Something else' },
] as const

// Profiles are missing on purpose: members close their own account in Settings.
const DELETE_URL: Partial<Record<ReportableType, (id: string, parentId?: string) => string>> = {
  post: (id) => `/api/posts/${id}`,
  job: (id) => `/api/jobs/${id}`,
  event: (id) => `/api/events/${id}`,
  service: (id) => `/api/services/${id}`,
  forum_topic: (id) => `/api/forums/topics/${id}`,
  forum_post: (id, topicId) => `/api/forums/topics/${topicId}/posts/${id}`,
  photo: (id) => `/api/photos/${id}`,
}

const NOUN: Record<ReportableType, string> = {
  post: 'post',
  job: 'job',
  event: 'event',
  service: 'service',
  forum_topic: 'topic',
  forum_post: 'reply',
  profile: 'profile',
  photo: 'photo',
}

interface Props {
  type: ReportableType
  id: string
  /** Author's profile id; owners see Delete instead of Report. */
  ownerId: string | null | undefined
  /** Topic id, needed to delete a forum reply. */
  parentId?: string
  /** Called after a delete. Without it the page refreshes, or goes to redirectTo. */
  onDeleted?: () => void
  redirectTo?: string
  /** Extra menu items shown above Report/Delete. */
  children?: ReactNode
}

/** "⋯" menu for a piece of content: report it, or delete it if it is yours (or you moderate). */
export function ContentActionsMenu({ type, id, ownerId, parentId, onDeleted, redirectTo, children }: Props) {
  const viewer = useViewer()
  const router = useRouter()
  const [reportOpen, setReportOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [reason, setReason] = useState<string>('')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)

  const isOwner = Boolean(viewer && ownerId && viewer.id === ownerId)
  const deleteUrl = DELETE_URL[type]?.(id, parentId)
  const canDelete = Boolean(deleteUrl) && (isOwner || Boolean(viewer?.is_admin))
  const noun = NOUN[type]

  const submitReport = async () => {
    if (!reason) {
      toast.error('Choose a reason')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content_type: type, content_id: id, reason, details }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || 'Could not send report')
      toast.success('Thanks. Our moderators will review this.')
      setReportOpen(false)
      setReason('')
      setDetails('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send report')
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteUrl) return
    setBusy(true)
    try {
      const res = await fetch(deleteUrl, { method: 'DELETE' })
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || `Could not delete ${noun}`)
      toast.success(`${noun.charAt(0).toUpperCase() + noun.slice(1)} deleted`)
      setDeleteOpen(false)
      if (onDeleted) onDeleted()
      else if (redirectTo) router.push(redirectTo)
      else router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Could not delete ${noun}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label="More actions">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {children}
          {!isOwner && (
            <DropdownMenuItem
              onSelect={() => {
                if (!viewer) {
                  toast.error('Please log in to report content')
                  return
                }
                setReportOpen(true)
              }}
            >
              <Flag className="h-4 w-4 mr-2" />
              Report {noun}
            </DropdownMenuItem>
          )}
          {canDelete && (
            <DropdownMenuItem onSelect={() => setDeleteOpen(true)} className="text-red-600">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete {noun}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={reportOpen} onOpenChange={(o) => !busy && setReportOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report this {noun}</DialogTitle>
            <DialogDescription>
              Reports are private. The person who posted it will not see who reported it.
            </DialogDescription>
          </DialogHeader>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium mb-1">Why are you reporting it?</legend>
            {REASONS.map((r) => (
              <label key={r.value} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="report-reason"
                  value={r.value}
                  checked={reason === r.value}
                  onChange={() => setReason(r.value)}
                  className="accent-[var(--terracotta)]"
                />
                {r.label}
              </label>
            ))}
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor="report-details">Anything else we should know? (optional)</Label>
            <Textarea
              id="report-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={2000}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={submitReport} disabled={busy || !reason}>
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Send report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={(o) => !busy && setDeleteOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this {noun}?</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
