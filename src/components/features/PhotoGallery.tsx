'use client'

import { useRef, useState } from 'react'
import { ImagePlus, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PhotoGrid } from '@/components/features/PhotoGrid'
import { addGalleryPhoto } from '@/lib/api/client'
import { MAX_GALLERY_PHOTOS } from '@/lib/photo-limits'
import { toSharedJpeg } from '@/lib/resize-photo'
import type { Photo } from '@/types/database'

interface Props {
  photos: Photo[]
  ownerId: string
  ownerName: string
  /** Set on the member's own page, where they can add photos. */
  editable?: boolean
  onChange: (update: (photos: Photo[]) => Photo[]) => void
}

/** The Photos section of a profile: the member's gallery plus photos from their posts. */
export function PhotoGallery({ photos, ownerId, ownerName, editable = false, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const used = photos.filter((p) => !p.post_id).length
  const space = MAX_GALLERY_PHOTOS - used

  const addFiles = async (files: File[]) => {
    if (files.length > space) {
      toast.info(`You have room for ${space} more, so we will add the first ${space}.`)
    }
    setBusy(true)
    let added = 0
    for (const file of files.slice(0, space)) {
      let jpeg: Blob
      try {
        jpeg = await toSharedJpeg(file)
      } catch {
        toast.error(`We could not open ${file.name}. Please choose a photo.`)
        continue
      }
      const { data, error } = await addGalleryPhoto<Photo>(jpeg)
      if (error || !data) {
        toast.error(error?.message ?? 'Something went wrong')
        break
      }
      added += 1
      onChange((current) => [data, ...current])
    }
    setBusy(false)
    if (added > 0) toast.success(added === 1 ? 'Photo added' : `${added} photos added`)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-baseline justify-between">
          Photos
          {editable && (
            <span className="text-sm font-normal text-muted-foreground">
              {used} of {MAX_GALLERY_PHOTOS} added
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!editable && photos.length === 0 ? (
          <p className="text-sm text-muted-foreground">No photos yet.</p>
        ) : (
          <PhotoGrid
            photos={photos}
            ownerId={ownerId}
            ownerName={ownerName}
            className="grid-cols-3 sm:grid-cols-4 gap-2"
            sizes="(max-width: 640px) 33vw, 200px"
            onDeleted={(id) => onChange((current) => current.filter((p) => p.id !== id))}
          >
            {editable && space > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => input.current?.click()}
                className="aspect-square flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-[var(--clay-300)] text-sm text-[var(--clay-600)] hover:border-[var(--terracotta)] hover:text-[var(--terracotta)]"
              >
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                {busy ? 'Adding' : 'Add photos'}
              </button>
            )}
          </PhotoGrid>
        )}
        {editable && (
          <>
            <input
              ref={input}
              type="file"
              accept="image/*"
              multiple
              hidden
              data-testid="gallery-input"
              onChange={(e) => {
                void addFiles(Array.from(e.target.files ?? []))
                e.target.value = '' // so choosing the same file again still fires
              }}
            />
            <p className="mt-3 text-xs text-muted-foreground">
              Photos from your posts appear here too. Other members can see them while your profile is public.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
