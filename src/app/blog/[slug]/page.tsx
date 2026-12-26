import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlogMarkdown } from '@/components/blog/BlogMarkdown';
import { blogBody, blogExcerpt, blogPosts, formatBlogDate } from '@/lib/blog-posts';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);
  if (!post) return { title: 'Post not found — Join Jamii' };

  const description = post.description ?? blogExcerpt(post);
  const url = `/blog/${post.slug}`;
  return {
    title: `${post.title} — Join Jamii`,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'article', title: post.title, description, url, publishedTime: post.date },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);

  if (!post) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="mb-6">
        <Link href="/blog" passHref>
          <Button variant="outline" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Blog
          </Button>
        </Link>
      </div>

      <h1 className="text-display text-4xl font-bold text-[var(--clay)] dark:text-[var(--clay-50)] mb-4">{post.title}</h1>
      <p className="text-[var(--clay-600)] dark:text-[var(--clay-400)] text-sm mb-6">
        By {post.author} · {formatBlogDate(post.date)} · {post.category}
      </p>

      <article>
        <BlogMarkdown>{blogBody(post)}</BlogMarkdown>
      </article>
    </div>
  );
}
