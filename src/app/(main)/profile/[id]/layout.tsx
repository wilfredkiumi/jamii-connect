import type { Metadata } from 'next';
import { UUID } from '@/lib/api/content-routes';
import { getMemberProfile } from '@/lib/db/profiles';

/**
 * Server-side title and description for a member's public page, so search
 * engines and link previews show who it is. Private or unknown profiles get a
 * generic title and are kept out of search results.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const fallback: Metadata = { title: 'Member — Join Jamii', robots: { index: false } };
  if (!UUID.test(id)) return fallback;

  const member = await getMemberProfile(id, null).catch(() => null);
  if (!member) return fallback;

  const name = member.full_name || member.username || 'Jamii member';
  const work = [member.profession, member.company].filter(Boolean).join(' at ');
  const from = member.heritage_countries?.length ? `from ${member.heritage_countries.join(', ')}` : '';
  const livesIn = member.country ? `in ${[member.location, member.country].filter(Boolean).join(', ')}` : '';
  const summary = [work, [from, livesIn].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
  const description = summary
    ? `${name} on Join Jamii: ${summary}.`
    : `${name} is on Join Jamii, connecting African & Caribbean families across the diaspora.`;

  return {
    title: `${name} — Join Jamii`,
    description,
    alternates: { canonical: `/profile/${member.id}` },
    openGraph: {
      title: `${name} — Join Jamii`,
      description,
      type: 'profile',
      url: `/profile/${member.id}`,
      images: member.avatar_url ? [{ url: member.avatar_url }] : undefined,
    },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
