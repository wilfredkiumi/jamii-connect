'use client'

import { useRef, useState } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { PROFILE_PHOTO_CHANGED, removeProfilePhoto, uploadProfilePhoto } from '@/lib/api/client'

const SIZE = 512

/**
 * Crops to a centred square and re-encodes as a small JPEG. Re-encoding also
 * drops the photo's metadata, which on phones includes where it was taken.
 */
async function toSquareJpeg(file: File): Promise<Blob> {
  const src = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = src
    await img.decode()
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = SIZE
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available')
    // JPEG has no transparency; without this, clear areas turn black.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, SIZE, SIZE)
    ctx.drawImage(
      img,
      (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      SIZE,
      SIZE
    )
    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encoding failed'))), 'image/jpeg', 0.85)
    )
  } finally {
    URL.revokeObjectURL(src)
  }
}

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
