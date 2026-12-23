import React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatDistanceToNow } from 'date-fns';
import { forumCategories } from '@/lib/forums-data';
import { listForumStats } from '@/lib/db/forums';

export const dynamic = 'force-dynamic';

export default async function ForumsPage() {
  const stats = await listForumStats();
  const statFor = (c: string, f: string) =>
    stats.find((s) => s.category_slug === c && s.forum_slug === f);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-display text-4xl font-bold text-[var(--clay)] dark:text-[var(--clay-50)] mb-8">Community Forums</h1>

      {forumCategories.map((category) => (
        <div key={category.id} className="mb-10">
          <h2 className="text-2xl font-semibold text-[var(--clay-800)] dark:text-[var(--clay-100)] mb-4">{category.name}</h2>
          <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)] mb-6">{category.description}</p>
          
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {category.forums.map((forum) => (
              <Card key={forum.id} className="hover:shadow-lg transition-shadow duration-200 ease-in-out">
                <CardHeader>
                  <CardTitle>
                    <Link href={`/forums/${category.slug}/${forum.slug}`} className="text-[var(--terracotta)] hover:text-[var(--terracotta-light)] dark:text-[var(--terracotta-light)] dark:hover:text-[var(--clay-200)]">
                      {forum.name}
                    </Link>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)] mb-2">{forum.description}</p>
                  <div className="flex justify-between items-center text-sm text-[var(--clay-500)] dark:text-[var(--clay-400)]">
                    <span>Posts: {statFor(category.slug, forum.slug)?.posts ?? 0}</span>
                    <span>
                      {(() => {
                        const last = statFor(category.slug, forum.slug)?.last_activity;
                        return last
                          ? `Last activity: ${formatDistanceToNow(new Date(last), { addSuffix: true })}`
                          : 'No posts yet';
                      })()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <Separator className="my-8" />
        </div>
      ))}
    </div>
  );
}