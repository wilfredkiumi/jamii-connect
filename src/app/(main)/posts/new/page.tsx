'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ArrowLeft, ImagePlus, Loader2, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { createPost } from '@/lib/api/client'
import { MAX_POST_PHOTOS } from '@/lib/photo-limits'
import { toSharedJpeg } from '@/lib/resize-photo'
import type { Post } from '@/types/database'

interface DraftPhoto {
  blob: Blob
  preview: string
}

export default function NewPostPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [content, setContent] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<DraftPhoto[]>([])
  const [preparing, setPreparing] = useState(false)
  const [currentTag, setCurrentTag] = useState('')
  const [tags, setTags] = useState<string[]>([])

  // Previews hold memory until released, so release them when leaving the page.
  const previews = useRef(new Set<string>())
  useEffect(() => {
    const urls = previews.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const addPhotos = async (files: File[]) => {
    const space = MAX_POST_PHOTOS - photos.length
    if (files.length > space) toast.info(`A post can have up to ${MAX_POST_PHOTOS} photos.`)
    setPreparing(true)
    for (const file of files.slice(0, space)) {
      try {
        const blob = await toSharedJpeg(file)
        const preview = URL.createObjectURL(blob)
        previews.current.add(preview)
        setPhotos((prev) => [...prev, { blob, preview }])
      } catch {
        toast.error(`We could not open ${file.name}. Please choose a photo.`)
      }
    }
    setPreparing(false)
  }

  const addTag = () => {
    const tag = currentTag.trim().replace(/^#/, '').toLowerCase()
    if (tag && !tags.includes(tag)) {
      setTags((prev) => [...prev, tag])
      setCurrentTag('')
    }
  }

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() && photos.length === 0) {
      toast.error('Please write something or add a photo.')
      return
    }
    setLoading(true)
    const { data, error } = await createPost<Post>({
      content,
      tags,
      photos: photos.map((p) => p.blob),
    })
    setLoading(false)
    if (error || !data) {
      toast.error(error?.message ?? 'Failed to create post')
      return
    }
    toast.success('Posted!')
    router.push(`/posts/${data.id}`)
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <Link
        href="/posts"
        className="inline-flex items-center text-sm text-[var(--clay-500)] hover:text-[var(--terracotta)] mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to feed
      </Link>

      <h1 className="text-display text-3xl font-bold text-[var(--clay)] mb-2">New post</h1>
      <p className="text-[var(--clay-600)] mb-8">Share an update, question, or story with the community.</p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Post</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="content">Content</Label>
              <Textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={6}
                placeholder="What's on your mind?"
              />
            </div>

            <div className="space-y-2">
              <Label>Photos (up to {MAX_POST_PHOTOS})</Label>
              <div className="grid grid-cols-4 gap-2">
                {photos.map((photo, i) => (
                  <div key={photo.preview} className="relative aspect-square">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.preview}
                      alt={`Photo ${i + 1} to post`}
                      className="h-full w-full rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove photo ${i + 1}`}
                      onClick={() => setPhotos((prev) => prev.filter((p) => p !== photo))}
                      className="absolute right-1 top-1 rounded-full bg-black/70 p-1.5 text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {photos.length < MAX_POST_PHOTOS && (
                  <button
                    type="button"
                    disabled={preparing}
                    onClick={() => fileInput.current?.click()}
                    className="aspect-square flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-[var(--clay-300)] text-xs text-[var(--clay-600)] hover:border-[var(--terracotta)] hover:text-[var(--terracotta)]"
                  >
                    {preparing ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                    Add photos
                  </button>
                )}
              </div>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                multiple
                hidden
                data-testid="post-photos"
                onChange={(e) => {
                  void addPhotos(Array.from(e.target.files ?? []))
                  e.target.value = '' // so choosing the same file again still fires
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tag">Tags</Label>
              <div className="flex gap-2">
                <Input
                  id="tag"
                  value={currentTag}
                  onChange={(e) => setCurrentTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addTag()
                    }
                  }}
                  placeholder="Add a tag and press Enter"
                />
                <Button type="button" variant="outline" onClick={addTag}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--clay-100)] text-sm text-[var(--clay-700)]"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove ${tag}`}
                        className="text-[var(--clay-500)] hover:text-[var(--terracotta)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end space-x-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading || preparing}
            className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
          >
            {loading ? 'Posting...' : 'Post'}
          </Button>
        </div>
      </form>
    </div>
  )
}
