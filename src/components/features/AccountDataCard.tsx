'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Download, Trash2, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { deleteCognitoUser, signOutUser } from '@/lib/amplify/auth'

/** "Your data" settings: download a copy, or delete the account. */
export function AccountDataCard() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: confirmText }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) throw new Error(body?.error || 'Could not delete your account')

      // App data is gone; now remove the login itself.
      try {
        await deleteCognitoUser()
        toast.success('Your account has been deleted.')
      } catch {
        // The data is erased but the login survived (e.g. an expired session).
        // Signing in again would quietly create a fresh, empty profile, so say so.
        await signOutUser().catch(() => undefined)
        toast.warning(
          'Your data has been deleted, but we could not remove your login. Email privacy@joinjamii.com and we will remove it for you.',
          { duration: 15000 }
        )
      }
      router.push('/')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete your account')
      setDeleting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <ShieldCheck className="h-5 w-5" />
          <span>Your Data</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-medium">Download your data</h3>
            <p className="text-sm text-muted-foreground">
              A copy of your profile, posts, listings, connections and payments as a JSON file.
            </p>
          </div>
          <Button variant="outline" asChild>
            <a href="/api/account/export" download>
              <Download className="h-4 w-4 mr-2" />
              Download
            </a>
          </Button>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-medium text-red-700">Delete your account</h3>
            <p className="text-sm text-muted-foreground">
              Permanently removes your profile and content. Forum replies stay but are anonymised.
              Payment records are kept for accounting, without your details.
            </p>
          </div>
          <Button variant="destructive" onClick={() => setOpen(true)}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete account
          </Button>
        </div>
      </CardContent>

      <Dialog open={open} onOpenChange={(o) => !deleting && setOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              This cannot be undone. Type <strong>DELETE</strong> to confirm.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
            aria-label="Type DELETE to confirm"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={confirmText !== 'DELETE' || deleting}
            >
              {deleting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
