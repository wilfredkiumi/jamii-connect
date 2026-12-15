import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight, Users, Calendar, Handshake } from 'lucide-react';
import { getInvitationByCode } from '@/lib/db/invitations';

export default async function InviteLandingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const invitation = await getInvitationByCode(code);

  if (!invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--clay-50)] px-4">
        <div className="max-w-md text-center space-y-4">
          <div className="text-5xl">🌍</div>
          <h1 className="text-display text-2xl text-[var(--clay)]">This invite link isn&apos;t valid</h1>
          <p className="text-[var(--clay-600)]">
            It may have expired or already been used. You can still join Jamii Connect directly.
          </p>
          <Button asChild className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white">
            <Link href="/signup">Join Jamii Connect <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </div>
    );
  }

  const inviterName = invitation.inviter_name || invitation.inviter_username || 'a Jamii Connect member';
  const signupHref = `/signup?ref=${encodeURIComponent(invitation.code)}`;

  return (
    <div className="min-h-screen bg-[var(--clay)] text-white pattern-kente">
      <div className="mx-auto max-w-2xl px-6 py-20 lg:py-28 text-center">
        <div className="w-16 h-16 bg-[var(--terracotta)] rounded-full flex items-center justify-center mx-auto mb-8">
          <span className="text-white font-bold text-2xl">JC</span>
        </div>

        <p className="text-[var(--gold-light)] font-medium text-sm uppercase tracking-widest mb-4">
          You&apos;ve been invited
        </p>
        <h1 className="text-display text-4xl sm:text-5xl mb-6">
          {inviterName} invites you to
          <br />
          <span className="text-[var(--terracotta-light)]">Jamii Connect</span>
        </h1>
        <p className="text-lg text-[var(--clay-300)] max-w-lg mx-auto mb-10 leading-relaxed">
          The home for African &amp; Caribbean diaspora communities. Find your people, your events,
          your services, and your next opportunity — all in one place.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <Button
            size="lg"
            className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white px-8 h-12 text-base font-semibold"
            asChild
          >
            <Link href={signupHref}>
              Accept invitation <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="bg-transparent border border-[var(--clay-500)] text-white hover:bg-[var(--clay-700)] h-12 text-base shadow-none"
            asChild
          >
            <Link href="/events">Browse what&apos;s happening</Link>
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-[var(--clay-800)]/60 rounded-xl p-4">
            <Users className="h-6 w-6 text-[var(--gold-light)] mx-auto mb-2" />
            <p className="text-sm text-[var(--clay-200)]">Find your people</p>
          </div>
          <div className="bg-[var(--clay-800)]/60 rounded-xl p-4">
            <Calendar className="h-6 w-6 text-[var(--gold-light)] mx-auto mb-2" />
            <p className="text-sm text-[var(--clay-200)]">Events near you</p>
          </div>
          <div className="bg-[var(--clay-800)]/60 rounded-xl p-4">
            <Handshake className="h-6 w-6 text-[var(--gold-light)] mx-auto mb-2" />
            <p className="text-sm text-[var(--clay-200)]">Trusted services</p>
          </div>
        </div>
      </div>
    </div>
  );
}
