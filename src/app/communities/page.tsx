import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { communities } from '@/lib/communities-data'

export const metadata = {
  title: 'Communities — Jamii Connect',
  description:
    'Browse and join the African & Caribbean diaspora communities on Jamii Connect.',
}

export default function CommunitiesPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-6xl">
      <section className="text-center mb-12">
        <h1 className="text-display text-4xl font-bold text-[var(--clay)] mb-4">
          Diaspora communities
        </h1>
        <p className="text-lg text-[var(--clay-600)] max-w-2xl mx-auto">
          Find your people. Each community has its own page with members, events, jobs, and
          services. Don't see yours?{' '}
          <Link href="/contact" className="text-[var(--terracotta)] hover:underline">
            Let us know
          </Link>
          .
        </p>
      </section>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {communities.map((c) => (
          <Card key={c.slug} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <Link href={`/communities/${c.slug}`} className="block">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-4xl">{c.flag}</span>
                  <div>
                    <h2 className="text-lg font-semibold text-[var(--clay)]">{c.name}</h2>
                    <p className="text-sm text-[var(--clay-500)]">{c.members} members</p>
                  </div>
                </div>
                <p className="text-sm text-[var(--clay-600)]">{c.blurb}</p>
              </Link>
              <div className="mt-4">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/communities/${c.slug}`}>Visit community</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
