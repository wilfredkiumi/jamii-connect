import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { Topic } from '@/lib/forum-topics-data'

interface MockTopicViewProps {
  topic: Topic
  categorySlug: string
  forumSlug: string
  forumName: string
}

export function MockTopicView({ topic, categorySlug, forumSlug, forumName }: MockTopicViewProps) {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href={`/forums/${categorySlug}/${forumSlug}`} passHref>
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to {forumName}
          </Button>
        </Link>
        <h1 className="text-display text-4xl font-bold text-[var(--clay)] dark:text-[var(--clay-50)] mb-2">{topic.title}</h1>
        <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)] text-sm">
          Started by {topic.author.name} - {topic.views} views - {topic.replies} replies
        </p>
      </div>

      <div className="space-y-6">
        {topic.posts.map((post) => (
          <Card key={post.id} className="bg-white dark:bg-[var(--clay-800)] shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3 mb-4">
                <Avatar>
                  <AvatarImage src={post.author.avatar} />
                  <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">{post.author.name}</p>
                  {post.author.isModerator && (
                    <Badge variant="secondary" className="ml-2 bg-[var(--indigo)] text-white">Moderator</Badge>
                  )}
                  <p className="text-sm text-[var(--clay-500)] dark:text-[var(--clay-400)]">{post.createdAt}</p>
                </div>
              </div>
              <div className="prose dark:prose-invert max-w-none">
                <p className="text-[var(--clay-800)] dark:text-[var(--clay-200)] whitespace-pre-wrap">{post.content}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-8 bg-[var(--clay-50)] dark:bg-[var(--clay-800)] border-dashed">
        <CardHeader>
          <CardTitle className="text-xl text-[var(--clay)] dark:text-[var(--clay-50)]">Reply to Topic</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-[var(--clay-500)] dark:text-[var(--clay-400)]">
            This is a sample topic. To join the conversation, create a new topic in this forum and other members will be able to reply to you.
          </p>
          <Link href={`/forums/${categorySlug}/${forumSlug}/new`} passHref>
            <Button className="mt-4 bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
              Create a new topic
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
