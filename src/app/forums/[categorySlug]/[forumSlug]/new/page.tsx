'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { forumCategories } from '@/lib/forums-data'

export default function NewTopicPage() {
  const router = useRouter()
  const params = useParams<{ categorySlug: string; forumSlug: string }>()
  const categorySlug = params.categorySlug
  const forumSlug = params.forumSlug

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [authorName, setAuthorName] = useState('')

  useEffect(() => {
    const stored = localStorage.getItem('jamii_profile_name')
    if (stored) setAuthorName(stored)
  }, [])

  const category = forumCategories.find((cat) => cat.slug === categorySlug)
  const forum = category?.forums.find((f) => f.slug === forumSlug)

  if (!category || !forum) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p className="text-[var(--clay-600)]">Forum not found.</p>
        <Link href="/forums" className="text-[var(--terracotta)] hover:underline">
          Back to forums
        </Link>
      </div>
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) {
      toast.error('Please add a title and content for your topic.')
      return
    }

    // Forums are currently client-side only. We persist the new topic to
    // localStorage so it appears in the forum list until we build a backend.
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    const newTopic = {
      id: `local-${Date.now()}`,
      title: title.trim(),
      slug,
      author: {
        id: 'local-user',
        name: authorName || 'You',
        avatar: '/avatars/avatar-1.png',
      },
      views: 0,
      replies: 0,
      lastActivity: 'just now',
      posts: [
        {
          id: `local-post-${Date.now()}`,
          author: {
            id: 'local-user',
            name: authorName || 'You',
            avatar: '/avatars/avatar-1.png',
          },
          content: content.trim(),
          upvotes: 0,
          downvotes: 0,
          createdAt: 'just now',
        },
      ],
    }

    const key = `jamii_forum_topics_${categorySlug}_${forumSlug}`
    const existing = JSON.parse(localStorage.getItem(key) || '[]')
    existing.unshift(newTopic)
    localStorage.setItem(key, JSON.stringify(existing))

    toast.success('Topic created!')
    router.push(`/forums/${categorySlug}/${forumSlug}/${slug}`)
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Link
        href={`/forums/${categorySlug}/${forumSlug}`}
        className="inline-flex items-center text-sm text-[var(--clay-500)] hover:text-[var(--terracotta)] mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to {forum.name}
      </Link>

      <h1 className="text-display text-3xl font-bold text-[var(--clay)] mb-2">
        Create a new topic
      </h1>
      <p className="text-[var(--clay-600)] mb-8">
        Start a discussion in {forum.name}.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Topic</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="authorName">Your name</Label>
              <Input
                id="authorName"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="How should we credit you?"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="A short, clear topic title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">Content *</Label>
              <Textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
                rows={8}
                placeholder="Write your post here..."
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end space-x-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button
            type="submit"
            className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
          >
            Create topic
          </Button>
        </div>
      </form>
    </div>
  )
}
