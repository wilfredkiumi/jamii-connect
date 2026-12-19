'use client'

import { useState, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { ContentActionsMenu } from '@/components/features/ContentActionsMenu'
import { cn } from '@/lib/utils'
import type { Photo } from '@/types/database'

interface Props {
  photos: Photo[]
  ownerId: string
  ownerName: string
  /** Grid columns and gaps. */
  className?: string
  /** Shape of one tile, given its position. */
  tileClassName?: (index: number) => string
  /** Tells the browser how wide a tile is, so it downloads a suitable size. */
  sizes: string
  onDeleted: (id: string) => void
  /** Shown before the photos, such as an "Add" tile. */
  children?: ReactNode
}

/** Photo tiles that open full size, where each photo can be reported or deleted. */
export function PhotoGrid({
  photos, ownerId, ownerName, className, tileClassName, sizes, onDeleted, children,
}: Props) {
  const [openId, setOpenId] = useState<string | null>(null)
  const index = photos.findIndex((p) => p.id === openId)
  const open = photos[index]
  const alt = (i: number) => `Photo ${i + 1} of ${photos.length} from ${ownerName}`

  return (
    <>
      <div className={cn('grid', className)}>
        {children}
        {photos.map((photo, i) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setOpenId(photo.id)}
            aria-label={`Open ${alt(i).toLowerCase()}`}
            className={cn(
              'relative overflow-hidden rounded-lg bg-[var(--clay-100)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--terracotta)]',
              tileClassName?.(i) ?? 'aspect-square'
            )}
          >
            <Image src={photo.url} alt="" fill sizes={sizes} className="object-cover" />
          </button>
        ))}
      </div>

      <Dialog open={Boolean(open)} onOpenChange={(o) => !o && setOpenId(null)}>
        {open && (
          <DialogContent className="sm:max-w-3xl p-3 pt-12 gap-3" aria-describedby={undefined}>
            <DialogTitle className="sr-only">{alt(index)}</DialogTitle>
            <div className="relative h-[65vh] w-full">
              <Image src={open.url} alt={alt(index)} fill sizes="(max-width: 768px) 100vw, 768px" className="object-contain" />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-sm text-[var(--clay-600)]">
                {photos.length > 1 && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Previous photo"
                      disabled={index === 0}
                      onClick={() => setOpenId(photos[index - 1].id)}
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </Button>
                    {index + 1} of {photos.length}
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Next photo"
                      disabled={index === photos.length - 1}
                      onClick={() => setOpenId(photos[index + 1].id)}
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-3">
                {open.post_id && (
                  <Link href={`/posts/${open.post_id}`} className="text-sm text-[var(--terracotta)] hover:underline">
                    View post
                  </Link>
                )}
                <ContentActionsMenu
                  type="photo"
                  id={open.id}
                  ownerId={ownerId}
                  onDeleted={() => {
                    setOpenId(null)
                    onDeleted(open.id)
                  }}
                />
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
