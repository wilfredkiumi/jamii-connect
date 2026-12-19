import React from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { blogExcerpt, blogPosts, formatBlogDate } from '@/lib/blog-posts';

export default function BlogPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-display text-4xl font-bold text-[var(--clay)] dark:text-[var(--clay-50)] mb-8 text-center">Stories from the diaspora</h1>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {blogPosts.map((post) => (
          <Card key={post.slug} className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-200 ease-in-out">
            <Link href={`/blog/${post.slug}`} passHref>
              <div className="relative w-full h-48 bg-[var(--clay)] pattern-kente flex items-end p-6 rounded-t-lg">
                <span className="text-[var(--gold-light)] text-xs font-medium uppercase tracking-widest">
                  {post.category}
                </span>
              </div>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold text-[var(--clay)] dark:text-[var(--clay-50)] mb-2 hover:text-[var(--terracotta-light)] dark:hover:text-blue-300 transition-colors">
                  {post.title}
                </h2>
                <p className="text-sm text-[var(--clay-600)] dark:text-[var(--clay-400)] mb-4">
                  By {post.author} · {formatBlogDate(post.date)}
                </p>
                <p className="text-[var(--clay-600)] dark:text-[var(--clay-300)] text-sm line-clamp-3">
                  {blogExcerpt(post)}
                </p>
              </CardContent>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
