import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { HometownStrands } from '@/components/brand/Strands';
import { getInvitationByCode } from '@/lib/db/invitations';

export default async function InviteLandingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const invitation = await getInvitationByCode(code);

  if (!invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--clay-50)] px-4">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-display text-2xl text-[var(--clay)]">This invite link isn&apos;t valid</h1>
          <p className="text-[var(--clay-600)]">
            It may have expired or already been used. You can still sign up directly.
          </p>
          <Button asChild className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-dark)] text-white">
            <Link href="/signup">Create your profile</Link>
          </Button>
        </div>
      </div>
    );
  }

  const inviterName = invitation.inviter_name || invitation.inviter_username || 'a Join Jamii member';
  const signupHref = `/signup?ref=${encodeURIComponent(invitation.code)}`;

  return (
    <div className="bg-[var(--clay)] text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-12 sm:py-16 lg:min-h-[min(calc(100svh-56px),800px)] lg:grid-cols-[5fr_6fr] lg:gap-16">
        <div>
          <h1 className="text-display text-4xl sm:text-6xl">{inviterName} invites you to Join Jamii</h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-[var(--clay-300)]">
            The home for African and Caribbean diaspora communities. Find your people, events near
            you, services from people who get it, and your next job.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button className="h-12 rounded-lg px-6 text-base" asChild>
              <Link href={signupHref}>Accept invitation</Link>
            </Button>
            <Button
              className="h-12 rounded-lg border border-white/15 bg-white/5 px-6 text-base text-white hover:bg-white/10"
              asChild
            >
              <Link href="/events">Browse what&rsquo;s happening</Link>
            </Button>
          </div>
        </div>
        <HometownStrands />
      </div>
    </div>
  );
}
