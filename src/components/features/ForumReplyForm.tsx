'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { createForumReply } from '@/lib/api/client'

interface ForumReplyFormProps {
  topicId: string
  categorySlug: string
  forumSlug: string
}

export function ForumReplyForm({ topicId, categorySlug, forumSlug }: ForumReplyFormProps) {
  const router = useRouter()
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) {
      toast.error('Please write a reply before posting.')
      return
    }
    setSubmitting(true)
    const { error } = await createForumReply(topicId, content.trim())
    setSubmitting(false)
    if (error) {
      toast.error(error.message || 'Could not post reply. Are you logged in?')
      return
    }
    toast.success('Reply posted!')
    setContent('')
    router.refresh()
  }

  return (
    <Card className="mt-8 bg-white dark:bg-[var(--clay-800)]">
      <CardHeader>
        <CardTitle className="text-xl text-[var(--clay)] dark:text-[var(--clay-50)]">Reply to Topic</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <Textarea
            placeholder="Write your reply here..."
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="mb-4 bg-[var(--clay-50)] dark:bg-[var(--clay-800)] text-[var(--clay)] dark:text-[var(--clay-100)] border-[var(--clay-300)] dark:border-[var(--clay-600)]"
          />
          <Button
            type="submit"
            disabled={submitting}
            className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white"
          >
            {submitting ? 'Posting...' : 'Post Reply'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
