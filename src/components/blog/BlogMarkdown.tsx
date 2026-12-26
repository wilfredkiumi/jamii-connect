import React from 'react';
import Link from 'next/link';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

const heading = 'text-display font-semibold text-balance text-[var(--clay)] dark:text-[var(--clay-50)]';

const components: Components = {
  h2: ({ children }) => <h2 className={`${heading} text-2xl mt-12 mb-4`}>{children}</h2>,
  h3: ({ children }) => <h3 className={`${heading} text-xl mt-8 mb-3`}>{children}</h3>,
  p: ({ children }) => <p className="my-4">{children}</p>,
  ul: ({ children }) => <ul className="my-4 list-disc space-y-2 pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="my-4 list-decimal space-y-3 pl-6">{children}</ol>,
  blockquote: ({ children }) => (
    <blockquote className="my-6 rounded-lg bg-[var(--sand)] px-5 py-2 text-[var(--clay)] dark:bg-[var(--clay-800)] dark:text-[var(--clay-50)]">
      {children}
    </blockquote>
  ),
  a: ({ href = '', children }) => {
    const className =
      'text-[var(--terracotta)] underline underline-offset-4 hover:text-[var(--terracotta-light)] dark:text-[var(--gold-light)]';
    return href.startsWith('/') ? (
      <Link href={href} className={className}>{children}</Link>
    ) : (
      <a href={href} className={className}>{children}</a>
    );
  },
  // Focusable so keyboard users can scroll a table that is wider than the screen.
  table: ({ children }) => (
    <div role="region" aria-label="Table" tabIndex={0} className="my-6 overflow-x-auto rounded-lg border border-[var(--border)]">
      <table className="w-full border-collapse text-left text-base">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-[var(--sand)] dark:bg-[var(--clay-800)]">{children}</thead>,
  tr: ({ children }) => <tr className="border-b border-[var(--border)] last:border-b-0">{children}</tr>,
  th: ({ children }) => (
    <th scope="col" className="px-3 py-3 align-bottom font-semibold text-[var(--clay)] sm:px-4 dark:text-[var(--clay-50)]">
      {children}
    </th>
  ),
  td: ({ children }) => <td className="px-3 py-3 align-top tabular-nums sm:px-4">{children}</td>,
};

/** Blog post markdown, with tables, in the site's own type and colours. */
export function BlogMarkdown({ children }: { children: string }) {
  return (
    <div className="text-lg leading-relaxed text-[var(--clay-700)] dark:text-[var(--clay-300)]">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
