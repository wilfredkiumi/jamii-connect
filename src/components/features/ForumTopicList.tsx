import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { MessageCircle, Eye } from 'lucide-react'
import type { ForumTopicWithAuthor } from '@/types/database'
import type { Topic } from '@/lib/forum-topics-data'

interface ForumTopicListProps {
  categorySlug: string
  forumSlug: string
  dbTopics: ForumTopicWithAuthor[]
  mockTopics: Topic[]
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso)
    const now = new Date()
    const diffMs = now.getTime() - d.getTime()
    const diffMin = Math.floor(diffMs / 60000)
    const diffHr = Math.floor(diffMin / 60)
    const diffDay = Math.floor(diffHr / 24)
    if (diffMin < 1) return 'just now'
    if (diffMin < 60) return `${diffMin}m ago`
    if (diffHr < 24) return `${diffHr}h ago`
    if (diffDay < 30) return `${diffDay}d ago`
    return d.toLocaleDateString()
  } catch {
    return iso
  }
}

export function ForumTopicList({
  categorySlug,
  forumSlug,
  dbTopics,
  mockTopics,
}: ForumTopicListProps) {
  if (dbTopics.length === 0 && mockTopics.length === 0) {
    return (
      <p className="text-[var(--clay-500)] dark:text-[var(--clay-400)]">
        No topics yet in this forum. Be the first to create one!
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {dbTopics.map((topic) => (
        <Card key={topic.id} className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <Link href={`/forums/${categorySlug}/${forumSlug}/${topic.slug}`} passHref>
              <h2 className="text-xl font-semibold text-[var(--terracotta)] hover:text-[var(--terracotta-light)] dark:text-[var(--terracotta-light)] dark:hover:text-[var(--clay-200)] cursor-pointer">
                {topic.title}
              </h2>
            </Link>
            <p className="text-sm text-[var(--clay-600)] dark:text-[var(--clay-300)] mt-1">
              Started by {topic.author?.full_name || 'Unknown'} - Last activity: {formatDate(topic.updated_at)}
            </p>
            <div className="flex items-center space-x-4 text-sm text-[var(--clay-500)] dark:text-[var(--clay-400)] mt-2">
              <span className="flex items-center">
                <MessageCircle className="w-4 h-4 mr-1" /> {topic.replies_count} replies
              </span>
              <span className="flex items-center">
                <Eye className="w-4 h-4 mr-1" /> {topic.views_count} views
              </span>
            </div>
          </CardContent>
        </Card>
      ))}

      {mockTopics.length > 0 && (
        <>
          {dbTopics.length > 0 && (
            <p className="text-xs uppercase tracking-wide text-[var(--clay-400)] pt-4 pb-2">
              Sample topics
            </p>
          )}
          {mockTopics.map((topic) => (
            <Card key={topic.id} className="hover:shadow-md transition-shadow opacity-90">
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
        </>
      )}
    </div>
  )
}
