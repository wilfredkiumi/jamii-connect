'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Loader2, Sparkles } from 'lucide-react'
import { draftListing } from '@/lib/api/client'

export interface ListingDraft {
  title: string
  description: string
  tags: string[]
  requirements: string[]
  benefits: string[]
}

const PLACEHOLDER: Record<'job' | 'event' | 'service', string> = {
  job: 'e.g. Junior accountant, Atlanta office, $55-60k, 2 days remote, must know QuickBooks, apply by email to jobs@…',
  event: 'e.g. Ghanaian Independence Day party, Sat 7 March, 7pm till late, Digbeth, £15, DJ and jollof, family friendly till 10',
  service: 'e.g. Braiding and locs in Croydon, 10 years experience, home visits, kids welcome, book on WhatsApp',
}

/**
 * "Write it for me": the member types rough notes and the AI fills in the
 * title, description and tags. The draft goes into the form for them to edit;
 * nothing is posted until they submit the form.
 */
export function ListingWriter({
  kind,
  context,
  onDraft,
}: {
  kind: 'job' | 'event' | 'service'
  context: Record<string, unknown>
  onDraft: (draft: ListingDraft) => void
}) {
  const [open, setOpen] = useState(false)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  const write = async () => {
    setBusy(true)
    const { data, error } = await draftListing(kind, notes, context)
    setBusy(false)
    if (error || !data) {
      toast.error(error?.message || 'Could not write that just now')
      return
    }
    onDraft(data)
    toast.success('Draft added below. Check it and edit anything before posting.')
    setOpen(false)
  }

  if (!open) {
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)} className="w-full border-dashed border-[var(--gold)]">
        <Sparkles className="h-4 w-4 mr-2 text-[var(--gold)]" />
        Write it for me from a few notes
      </Button>
    )
  }

  return (
    <div className="rounded-lg border border-[var(--gold)] bg-[var(--clay-50)] p-4 space-y-3">
      <p className="text-sm font-medium flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[var(--gold)]" /> Jot down the details in any order
      </p>
      <Textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value.slice(0, 3000))}
        rows={4}
        placeholder={PLACEHOLDER[kind]}
        aria-label="Notes for the writing helper"
      />
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        <Button
          type="button"
          onClick={write}
          disabled={busy || notes.trim().length < 15}
          className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
        >
          {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
          Write draft
        </Button>
      </div>
    </div>
  )
}
