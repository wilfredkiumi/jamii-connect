'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Loader2, Plus, Sparkles } from 'lucide-react'
import { draftBio } from '@/lib/api/client'

/**
 * "Help me write this": a few rough lines become three bio drafts to pick
 * from, plus interest and skill suggestions. Picking only fills the form;
 * the member still presses Save.
 */
export default function BioHelper({
  onPickBio,
  onAddInterest,
  onAddSkill,
}: {
  onPickBio: (bio: string) => void
  onAddInterest: (interest: string) => void
  onAddSkill: (skill: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [bios, setBios] = useState<string[]>([])
  const [interests, setInterests] = useState<string[]>([])
  const [skills, setSkills] = useState<string[]>([])

  const write = async () => {
    setBusy(true)
    const { data, error } = await draftBio(notes)
    setBusy(false)
    if (error || !data) {
      toast.error(error?.message || 'Could not write that just now')
      return
    }
    setBios(data.bios)
    setInterests(data.suggested_interests)
    setSkills(data.suggested_skills)
  }

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Sparkles className="h-4 w-4 mr-2 text-[var(--gold)]" /> Help me write this
      </Button>
    )
  }

  return (
    <div className="rounded-lg border border-[var(--gold)] bg-[var(--clay-50)] p-4 space-y-3">
      <p className="text-sm font-medium">A few words about you, in any order</p>
      <Textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value.slice(0, 1000))}
        rows={3}
        placeholder="e.g. Nigerian, moved to Leeds in 2019, nurse at St James's, love Afrobeats and five-a-side, want to meet other Naija health workers"
        aria-label="Notes for the bio helper"
      />
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Close</Button>
        <Button
          type="button"
          size="sm"
          onClick={write}
          disabled={busy || notes.trim().length < 10}
          className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
        >
          {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
          {bios.length ? 'Try again' : 'Write my bio'}
        </Button>
      </div>

      {bios.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Tap one to use it, then edit and save.</p>
          {bios.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => onPickBio(b)}
              className="block w-full text-left text-sm rounded-md border border-[var(--clay-200)] bg-white p-3 hover:border-[var(--terracotta)]"
            >
              {b}
            </button>
          ))}
        </div>
      )}

      {(interests.length > 0 || skills.length > 0) && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Add to your profile:</p>
          <div className="flex flex-wrap gap-2">
            {interests.map((i) => (
              <Badge key={`i-${i}`} variant="secondary" className="cursor-pointer" onClick={() => { onAddInterest(i); setInterests((x) => x.filter((v) => v !== i)) }}>
                <Plus className="h-3 w-3 mr-1" />{i}
              </Badge>
            ))}
            {skills.map((s) => (
              <Badge key={`s-${s}`} variant="outline" className="cursor-pointer" onClick={() => { onAddSkill(s); setSkills((x) => x.filter((v) => v !== s)) }}>
                <Plus className="h-3 w-3 mr-1" />{s}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
