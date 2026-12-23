import React from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { blogExcerpt, blogPosts, formatBlogDate } from '@/lib/blog-posts';

export default function BlogPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:py-16">
      <PageHeader title="Blog" tone="terracotta" />

      <ul>
        {blogPosts.map((post) => (
          <li key={post.slug} className="mb-4">
            <Link
              href={`/blog/${post.slug}`}
              className="group grid gap-x-16 gap-y-3 rounded-2xl bg-[var(--sand)] p-6 sm:p-10 lg:grid-cols-[1fr_2fr]"
            >
              <p className="text-sm leading-relaxed text-[var(--clay-600)]">
                {post.category}
                <br />
                {formatBlogDate(post.date)}
              </p>
              <div className="max-w-2xl">
                <h2 className="text-display text-2xl text-[var(--clay)] transition-colors group-hover:text-[var(--terracotta)] sm:text-3xl">
                  {post.title}
                </h2>
                <p className="mt-3 line-clamp-3 leading-relaxed text-[var(--clay-700)]">{blogExcerpt(post)}</p>
                <p className="mt-3 text-sm text-[var(--clay-600)]">By {post.author}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
