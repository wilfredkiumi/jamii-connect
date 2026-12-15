'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { getPost } from '@/lib/api/client'
import type { PostWithAuthor } from '@/types/database'
import PostCard from '@/components/features/PostCard'

export default function PostDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const [post, setPost] = useState<PostWithAuthor | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { data, error } = await getPost<PostWithAuthor>(params.id)
        if (cancelled) return
        if (error || !data) {
          setNotFound(true)
        } else {
          setPost(data)
        }
      } catch {
        if (!cancelled) setNotFound(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [params.id])

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-2xl flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--clay-400)]" />
      </div>
    )
  }

  if (notFound || !post) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-2xl text-center">
        <h1 className="text-display text-2xl font-bold text-[var(--clay)] mb-2">Post not found</h1>
        <p className="text-[var(--clay-600)] mb-6">This post may have been removed.</p>
        <Button asChild variant="outline">
          <Link href="/posts">Back to feed</Link>
        </Button>
      </div>
    )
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

      <PostCard post={post} />

      <Card className="mt-6">
        <CardContent className="p-6 text-center text-sm text-[var(--clay-600)]">
          Comments coming soon. For now, reach out to the author directly.
        </CardContent>
      </Card>
    </div>
  )
}
