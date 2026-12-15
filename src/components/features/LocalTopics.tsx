'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { MessageCircle, Eye } from 'lucide-react'
import type { Topic } from '@/lib/forum-topics-data'

interface LocalTopicsProps {
  categorySlug: string
  forumSlug: string
  fallbackTopics: Topic[]
}

export function LocalTopics({ categorySlug, forumSlug, fallbackTopics }: LocalTopicsProps) {
  const [topics, setTopics] = useState<Topic[]>(fallbackTopics)

  useEffect(() => {
    const key = `jamii_forum_topics_${categorySlug}_${forumSlug}`
    const stored = JSON.parse(localStorage.getItem(key) || '[]')
    if (stored.length > 0) {
      setTopics([...stored, ...fallbackTopics])
    }
  }, [categorySlug, forumSlug, fallbackTopics])

  if (topics.length === 0) {
    return (
      <p className="text-[var(--clay-500)] dark:text-[var(--clay-400)]">
        No topics yet in this forum. Be the first to create one!
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {topics.map((topic) => (
        <Card key={topic.id} className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <Link href={`/forums/${categorySlug}/${forumSlug}/${topic.slug}`} passHref>
              <h2 className="text-xl font-semibold text-[var(--terracotta)] hover:text-[var(--terracotta-light)] dark:text-[var(--terracotta-light)] dark:hover:text-[var(--clay-200)] cursor-pointer">
                {topic.title}
              </h2>
            </Link>
            <p className="text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)] mt-1">
              Started by {topic.author.name} - Last activity: {topic.lastActivity}
            </p>
            <div className="flex items-center space-x-4 text-sm text-[var(--clay-500)] dark:text-[var(--clay-400)] mt-2">
              <span className="flex items-center">
                <MessageCircle className="w-4 h-4 mr-1" /> {topic.replies} replies
              </span>
              <span className="flex items-center">
                <Eye className="w-4 h-4 mr-1" /> {topic.views} views
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
