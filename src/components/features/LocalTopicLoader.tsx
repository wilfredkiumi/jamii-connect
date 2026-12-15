'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ThumbsUp, ThumbsDown, ArrowLeft } from 'lucide-react'
import type { Topic } from '@/lib/forum-topics-data'

interface LocalTopicLoaderProps {
  categorySlug: string
  forumSlug: string
  topicSlug: string
  forumName: string
}

export function LocalTopicLoader({
  categorySlug,
  forumSlug,
  topicSlug,
  forumName,
}: LocalTopicLoaderProps) {
  const [topic, setTopic] = useState<Topic | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const key = `jamii_forum_topics_${categorySlug}_${forumSlug}`
    const stored: Topic[] = JSON.parse(localStorage.getItem(key) || '[]')
    const found = stored.find((t) => t.slug === topicSlug)
    setTopic(found || null)
    setLoaded(true)
  }, [categorySlug, forumSlug, topicSlug])

  if (!loaded) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p className="text-[var(--clay-500)]">Loading...</p>
      </div>
    )
  }

  if (!topic) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Link href={`/forums/${categorySlug}/${forumSlug}`} passHref>
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to {forumName}
          </Button>
        </Link>
        <h1 className="text-display text-3xl font-bold text-[var(--clay)] mb-2">Topic not found</h1>
        <p className="text-[var(--clay-600)]">This topic may have been removed.</p>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href={`/forums/${categorySlug}/${forumSlug}`} passHref>
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to {forumName}
          </Button>
        </Link>
        <h1 className="text-display text-4xl font-bold text-[var(--clay)] dark:text-[var(--clay-50)] mb-2">
          {topic.title}
        </h1>
        <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)] text-sm">
          Started by {topic.author.name} - {topic.views} views - {topic.replies} replies
        </p>
      </div>

      <div className="space-y-6">
        {topic.posts.map((post) => (
          <Card key={post.id} className="bg-white dark:bg-[var(--clay-800)] shadow-sm">
            <CardContent className="p-6 flex space-x-4">
              <div className="flex flex-col items-center">
                <Button variant="ghost" size="icon" className="text-[var(--clay-400)] hover:text-blue-500">
                  <ThumbsUp className="h-5 w-5" />
                </Button>
                <span className="font-semibold text-[var(--clay-800)] dark:text-[var(--clay-100)]">
                  {post.upvotes - post.downvotes}
                </span>
                <Button variant="ghost" size="icon" className="text-[var(--clay-400)] hover:text-red-500">
                  <ThumbsDown className="h-5 w-5" />
                </Button>
              </div>
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-4">
                  <Avatar>
                    <AvatarImage src={post.author.avatar} />
                    <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
                      {post.author.name}
                    </p>
                    <p className="text-sm text-[var(--clay-500)] dark:text-[var(--clay-400)]">
                      {post.createdAt}
                    </p>
                  </div>
                </div>
                <div className="prose dark:prose-invert max-w-none">
                  <p className="text-[var(--clay-800)] dark:text-[var(--clay-200)]">{post.content}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-8 bg-white dark:bg-[var(--clay-800)]">
        <CardHeader>
          <CardTitle className="text-xl text-[var(--clay)] dark:text-[var(--clay-50)]">
            Reply to Topic
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Write your reply here..."
            rows={5}
            className="mb-4 bg-[var(--clay-50)] dark:bg-[var(--clay-800)] text-[var(--clay)] dark:text-[var(--clay-100)] border-[var(--clay-300)] dark:border-[var(--clay-600)]"
          />
          <Button className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
            Post Reply
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
