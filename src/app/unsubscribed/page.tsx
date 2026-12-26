import Link from 'next/link'

export const metadata = { title: 'Unsubscribed · Join Jamii', robots: { index: false } }

export default async function UnsubscribedPage({ searchParams }: { searchParams: Promise<{ error?: string; k?: string }> }) {
  const { error, k } = await searchParams
  const message =
    k === 'sponsored'
      ? 'We won’t send you sponsored emails from businesses any more. You can choose topics again in your notification settings.'
      : k === 'news'
        ? 'We won’t email you Join Jamii news and offers any more. You can turn them back on in your notification settings.'
        : 'We won’t send you the Join Jamii digest any more. You can switch it back on, or choose daily or weekly, at any time.'
  return (
    <div className="container mx-auto px-4 py-20 max-w-lg text-center space-y-4">
      <h1 className="text-3xl font-bold text-[var(--clay)]">{error ? 'That link didn’t work' : 'You’re unsubscribed'}</h1>
      <p className="text-muted-foreground">
        {error
          ? 'The link may be incomplete. You can turn these emails off in your notification settings instead.'
          : message}
      </p>
      <Link href="/notifications?tab=settings" className="inline-block text-[var(--terracotta)] underline">
        Notification settings
      </Link>
    </div>
  )
}
