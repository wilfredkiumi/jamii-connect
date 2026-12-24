'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { forumCategories } from '@/lib/forums-data'
import { createForumTopic } from '@/lib/api/client'
import { getAuthenticatedUser } from '@/lib/amplify/auth'
import type { ForumTopic } from '@/types/database'

export default function NewTopicPage() {
  const router = useRouter()
  const params = useParams<{ categorySlug: string; forumSlug: string }>()
  const categorySlug = params.categorySlug
  const forumSlug = params.forumSlug

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)

  useEffect(() => {
    getAuthenticatedUser()
      .then((user) => {
        setAuthenticated(!!user)
        setAuthChecked(true)
        if (!user) {
          const signupUrl = `/signup?callbackUrl=${encodeURIComponent(`/forums/${categorySlug}/${forumSlug}/new`)}`
          router.replace(signupUrl)
        }
      })
      .catch(() => {
        setAuthChecked(true)
        const signupUrl = `/signup?callbackUrl=${encodeURIComponent(`/forums/${categorySlug}/${forumSlug}/new`)}`
        router.replace(signupUrl)
      })
  }, [router, categorySlug, forumSlug])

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

  if (authChecked && !authenticated) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--terracotta)]" />
          <span className="ml-2 text-[var(--clay-600)]">Taking you to sign-up…</span>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) {
      toast.error('Please add a title and content for your topic.')
      return
    }
    setSubmitting(true)
    const { data, error } = await createForumTopic<ForumTopic>({
      category_slug: categorySlug,
      forum_slug: forumSlug,
      title: title.trim(),
      content: content.trim(),
    })
    setSubmitting(false)
    if (error || !data) {
      toast.error(error?.message || 'Could not create topic. Are you logged in?')
      return
    }
    toast.success('Topic created!')
    router.push(`/forums/${categorySlug}/${forumSlug}/${data.slug}`)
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
            disabled={submitting}
            className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
          >
            {submitting ? 'Creating...' : 'Create topic'}
          </Button>
        </div>
      </form>
    </div>
  )
}
