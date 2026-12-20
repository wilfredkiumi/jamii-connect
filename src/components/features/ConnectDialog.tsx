'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Loader2, Sparkles, UserPlus } from 'lucide-react'
import { createConnection, suggestIcebreakers } from '@/lib/api/client'
import { useTrust } from '@/hooks/use-trust'

interface ConnectDialogProps {
  person: { id: string; full_name: string | null }
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called after the request is sent. */
  onSent?: () => void
}

/**
 * Sends a connection request with an optional note. "Suggest a message" asks
 * the AI for three notes based on what the two members share; the member
 * picks one, edits it, or writes their own.
 */
export default function ConnectDialog({ person, open, onOpenChange, onSent }: ConnectDialogProps) {
  const [message, setMessage] = useState('')
  const [ideas, setIdeas] = useState<string[]>([])
  const [suggesting, setSuggesting] = useState(false)
  const [sending, setSending] = useState(false)
  const firstName = person.full_name?.split(' ')[0] || 'them'
  const { trust } = useTrust()
  // New members can connect, but notes unlock once they're trusted.
  const notesLocked = trust !== null && !trust.trusted

  const suggest = async () => {
    setSuggesting(true)
    const { data, error } = await suggestIcebreakers(person.id)
    setSuggesting(false)
    if (error || !data) {
      toast.error(error?.message || 'No suggestions right now')
      return
    }
    setIdeas(data.messages)
  }

  const send = async () => {
    setSending(true)
    const { error } = await createConnection(person.id, notesLocked ? undefined : message.trim() || undefined)
    setSending(false)
    if (error) {
      toast.error(error.message)
      return
    }
    toast.success(`Request sent to ${firstName}`)
    setMessage('')
    setIdeas([])
    onOpenChange(false)
    onSent?.()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect with {person.full_name || 'this member'}</DialogTitle>
          <DialogDescription>
            {notesLocked
              ? 'Notes with connection requests unlock once a member vouches for you. Your request will still be sent.'
              : 'A short note makes people much more likely to accept.'}
          </DialogDescription>
        </DialogHeader>

        {!notesLocked && (
          <>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 500))}
            rows={4}
            maxLength={500}
            placeholder={`Hi ${firstName}, …`}
            aria-label="Message"
          />

          <div className="space-y-2">
            <Button type="button" variant="outline" size="sm" onClick={suggest} disabled={suggesting}>
              {suggesting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2 text-[var(--gold)]" />}
              {ideas.length ? 'More ideas' : 'Suggest a message'}
            </Button>
            {ideas.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => setMessage(idea)}
                className="block w-full text-left text-sm rounded-md border border-[var(--clay-200)] bg-[var(--clay-50)] p-3 hover:border-[var(--terracotta)]"
              >
                {idea}
              </button>
            ))}
          </div>
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={send} disabled={sending} className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
            {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
            Send request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
