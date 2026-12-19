import { MAX_SHARED_PHOTO_BYTES } from '@/lib/photo-limits'

const AVATAR_SIZE = 512
const MAX_EDGE = 1600

/**
 * Photos are redrawn in the browser before upload. That keeps them small and
 * drops their metadata, which on phones includes where they were taken.
 */
async function redraw(
  file: File,
  layout: (w: number, h: number) => { sx: number; sy: number; sw: number; sh: number; w: number; h: number }
): Promise<HTMLCanvasElement> {
  const src = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = src
    await img.decode()
    const { sx, sy, sw, sh, w, h } = layout(img.naturalWidth, img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available')
    // JPEG has no transparency; without this, clear areas turn black.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
    return canvas
  } finally {
    URL.revokeObjectURL(src)
  }
}

const encode = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encoding failed'))), 'image/jpeg', quality)
  )

/** Centred square, for profile photos. */
export async function toSquareJpeg(file: File): Promise<Blob> {
  const canvas = await redraw(file, (w, h) => {
    const side = Math.min(w, h)
    return { sx: (w - side) / 2, sy: (h - side) / 2, sw: side, sh: side, w: AVATAR_SIZE, h: AVATAR_SIZE }
  })
  return encode(canvas, 0.85)
}

/** Whole picture, for galleries and posts. */
export async function toSharedJpeg(file: File): Promise<Blob> {
  const canvas = await redraw(file, (w, h) => {
    const scale = Math.min(1, MAX_EDGE / Math.max(w, h))
    return {
      sx: 0, sy: 0, sw: w, sh: h,
      w: Math.max(1, Math.round(w * scale)),
      h: Math.max(1, Math.round(h * scale)),
    }
  })
  for (const quality of [0.82, 0.65, 0.45]) {
    const blob = await encode(canvas, quality)
    if (blob.size <= MAX_SHARED_PHOTO_BYTES) return blob
  }
  throw new Error('Photo is too detailed to shrink')
}
