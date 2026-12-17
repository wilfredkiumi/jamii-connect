import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft } from 'lucide-react';
import { forumTopicsData } from '@/lib/forum-topics-data';
import { forumCategories } from '@/lib/forums-data';
import { getTopic, listPostsByTopic, incrementTopicViews } from '@/lib/db/forums';
import { ForumReplyForm } from '@/components/features/ForumReplyForm';
import { ContentActionsMenu } from '@/components/features/ContentActionsMenu';
import { MockTopicView } from '@/components/features/MockTopicView';

interface TopicPageProps {
  params: Promise<{ categorySlug: string; forumSlug: string; topicSlug: string }>;
}

export default async function TopicPage({ params }: TopicPageProps) {
  const { categorySlug, forumSlug, topicSlug } = await params;

  const category = forumCategories.find((cat) => cat.slug === categorySlug);
  if (!category) notFound();

  const forum = category.forums.find((f) => f.slug === forumSlug);
  if (!forum) notFound();

  // Try DB first (shared across users).
  const dbTopic = await getTopic(categorySlug, forumSlug, topicSlug);

  if (dbTopic) {
    // Bump view count once per page load.
    await incrementTopicViews(dbTopic.id);
    const posts = await listPostsByTopic(dbTopic.id);

    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href={`/forums/${categorySlug}/${forumSlug}`} passHref>
            <Button variant="outline" className="mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to {forum.name}
            </Button>
          </Link>
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-display text-4xl font-bold text-[var(--clay)] dark:text-[var(--clay-50)] mb-2">{dbTopic.title}</h1>
            <ContentActionsMenu
              type="forum_topic"
              id={dbTopic.id}
              ownerId={dbTopic.author_id}
              redirectTo={`/forums/${categorySlug}/${forumSlug}`}
            />
          </div>
          <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)] text-sm">
            Started by {dbTopic.author?.full_name || 'Unknown'} - {dbTopic.views_count + 1} views - {dbTopic.replies_count} replies
          </p>
        </div>

        {/* Original post */}
        <Card className="bg-white dark:bg-[var(--clay-800)] shadow-sm mb-6">
          <CardContent className="p-6 flex space-x-4">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-4">
                <Avatar>
                  <AvatarImage src={dbTopic.author?.avatar_url || undefined} />
                  <AvatarFallback>{(dbTopic.author?.full_name || '?').charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
                    {dbTopic.author?.full_name || 'Unknown'}
                  </p>
                  <p className="text-sm text-[var(--clay-500)] dark:text-[var(--clay-400)]">
                    {new Date(dbTopic.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="prose dark:prose-invert max-w-none">
                <p className="text-[var(--clay-800)] dark:text-[var(--clay-200)] whitespace-pre-wrap">{dbTopic.content}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Replies */}
        {posts.length > 0 && (
          <div className="space-y-6">
            {posts.map((post) => (
              <Card key={post.id} className="bg-white dark:bg-[var(--clay-800)] shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="flex-1 flex items-center space-x-3">
                    <Avatar>
                      <AvatarImage src={post.author?.avatar_url || undefined} />
                      <AvatarFallback>{(post.author?.full_name || '?').charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold text-[var(--clay)] dark:text-[var(--clay-50)]">
                        {post.author?.full_name || 'Unknown'}
                      </p>
                      <p className="text-sm text-[var(--clay-500)] dark:text-[var(--clay-400)]">
                        {new Date(post.created_at).toLocaleString()}
                      </p>
                    </div>
                    </div>
                    <ContentActionsMenu
                      type="forum_post"
                      id={post.id}
                      parentId={dbTopic.id}
                      ownerId={post.author_id}
                    />
                  </div>
                  <div className="prose dark:prose-invert max-w-none">
                    <p className="text-[var(--clay-800)] dark:text-[var(--clay-200)] whitespace-pre-wrap">{post.content}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <ForumReplyForm topicId={dbTopic.id} categorySlug={categorySlug} forumSlug={forumSlug} />
      </div>
    );
  }

  // Fall back to mock data (sample topics shipped with the app).
  const topicsInForum = forumTopicsData[categorySlug]?.[forumSlug] || [];
  const mockTopic = topicsInForum.find((t) => t.slug === topicSlug);

  if (mockTopic) {
    return <MockTopicView topic={mockTopic} categorySlug={categorySlug} forumSlug={forumSlug} forumName={forum.name} />;
  }

  notFound();
}
