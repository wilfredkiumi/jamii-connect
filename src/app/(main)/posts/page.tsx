'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Plus, Loader2 } from 'lucide-react'
import { listPosts } from '@/lib/api/client'
import type { PostWithAuthor } from '@/types/database'
import PostCard from '@/components/features/PostCard'

export default function PostsPage() {
  const [posts, setPosts] = useState<PostWithAuthor[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { data, error } = await listPosts<PostWithAuthor>({ limit: 50 })
        if (!cancelled) {
          if (error) throw error
          setPosts(data || [])
        }
      } catch {
        if (!cancelled) setPosts([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-display text-3xl font-bold text-[var(--clay)]">Community feed</h1>
          <p className="text-[var(--clay-600)]">Updates, questions, and stories from the diaspora.</p>
        </div>
        <Button asChild className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
          <Link href="/posts/new">
            <Plus className="h-4 w-4 mr-2" />
            New post
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--clay-400)]" />
        </div>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <p className="text-[var(--clay-600)] mb-4">
              No posts yet. Be the first to share something with the community.
            </p>
            <Button asChild className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
              <Link href="/posts/new">Create a post</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  )
}
