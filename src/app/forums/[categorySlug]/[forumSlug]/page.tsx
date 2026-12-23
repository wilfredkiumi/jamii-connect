import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { forumCategories } from '@/lib/forums-data';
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

  const dbTopics = await listTopics(categorySlug, forumSlug);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <h1 className="text-display text-4xl text-[var(--clay)] dark:text-[var(--clay-50)] mb-4">{forum.name}</h1>
      <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)] mb-8">{forum.description}</p>

      <div className="mb-6">
        <Link href={`/forums/${categorySlug}/${forumSlug}/new`} passHref>
          <button className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white font-semibold py-2 px-4 rounded">
            Create New Topic
          </button>
        </Link>
      </div>

      <ForumTopicList
        categorySlug={categorySlug}
        forumSlug={forumSlug}
        dbTopics={dbTopics}
      />
    </div>
  );
}
