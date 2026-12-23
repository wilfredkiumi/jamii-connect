import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { blogBody, blogPosts, formatBlogDate } from '@/lib/blog-posts';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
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

      <article className="prose prose-lg dark:prose-invert max-w-none">
        <ReactMarkdown>{blogBody(post)}</ReactMarkdown>
      </article>
    </div>
  );
}
