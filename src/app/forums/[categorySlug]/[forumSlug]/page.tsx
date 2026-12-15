import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { forumCategories } from '@/lib/forums-data';
import { forumTopicsData, Topic } from '@/lib/forum-topics-data';
import { listTopics } from '@/lib/db/forums';
import { ForumTopicList } from '@/components/features/ForumTopicList';

interface ForumPageProps {
  params: Promise<{ categorySlug: string; forumSlug: string }>;
}

export default async function ForumPage({ params }: ForumPageProps) {
  const { categorySlug, forumSlug } = await params;

  const category = forumCategories.find((cat) => cat.slug === categorySlug);
  if (!category) {
    notFound();
  }

  const forum = category.forums.find((f) => f.slug === forumSlug);
  if (!forum) {
    notFound();
  }

  // Fetch DB-backed topics (shared across users). Mock topics are kept as a
  // fallback so forums aren't empty on a fresh database.
  const dbTopics = await listTopics(categorySlug, forumSlug);
  const mockTopics: Topic[] = forumTopicsData[categorySlug]?.[forumSlug] || [];

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-display text-4xl font-bold text-[var(--clay)] dark:text-[var(--clay-50)] mb-4">{forum.name}</h1>
      <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)] mb-8">{forum.description}</p>

      <div className="mb-6">
        <Link href={`/forums/${categorySlug}/${forumSlug}/new`} passHref>
          <button className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white font-bold py-2 px-4 rounded">
            Create New Topic
          </button>
        </Link>
      </div>

      <ForumTopicList
        categorySlug={categorySlug}
        forumSlug={forumSlug}
        dbTopics={dbTopics}
        mockTopics={mockTopics}
      />
    </div>
  );
}
