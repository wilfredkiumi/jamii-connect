'use client'

import { useRef, useState } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { PROFILE_PHOTO_CHANGED, removeProfilePhoto, uploadProfilePhoto } from '@/lib/api/client'
import { toSquareJpeg } from '@/lib/resize-photo'

export function ProfilePhoto({
  url,
  name,
  initials,
  onChange,
}: {
  url: string | null
  name: string
  initials: string
  onChange: (url: string | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const save = async (
    action: () => ReturnType<typeof uploadProfilePhoto>,
    success: string
  ) => {
    setBusy(true)
    const { data, error } = await action()
    setBusy(false)
    if (error || !data) {
      toast.error(error?.message ?? 'Something went wrong')
      return
    }
    onChange(data.avatar_url)
    window.dispatchEvent(new CustomEvent(PROFILE_PHOTO_CHANGED, { detail: data.avatar_url }))
    toast.success(success)
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    let photo: Blob
    try {
      photo = await toSquareJpeg(file)
    } catch {
      toast.error('We could not open that file. Please choose a photo.')
      return
    }
    await save(() => uploadProfilePhoto(photo), 'Photo updated')
  }

  return (
    <div className="flex flex-col items-center gap-3 shrink-0">
      <div className="relative">
        <Avatar className="w-24 h-24 border-4 border-[var(--terracotta)]/20">
          <AvatarImage src={url ?? undefined} alt={name} className="object-cover" />
          <AvatarFallback className="text-2xl bg-[var(--terracotta)] text-white">{initials}</AvatarFallback>
        </Avatar>
        <Button
          type="button"
          size="sm"
          disabled={busy}
          aria-label={url ? 'Change photo' : 'Add a photo'}
          onClick={() => input.current?.click()}
          className="absolute -bottom-2 -right-2 rounded-full h-9 w-9 p-0 bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)]"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void handleFile(e.target.files?.[0])
            e.target.value = '' // so choosing the same file again still fires
          }}
        />
      </div>
      {url && (
        <button
          type="button"
          disabled={busy}
          onClick={() => save(removeProfilePhoto, 'Photo removed')}
          className="text-xs text-[var(--clay-500)] underline hover:text-[var(--clay)]"
        >
          Remove photo
        </button>
      )}
    </div>
  )
}
