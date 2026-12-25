import type { Metadata } from 'next';
import InviteCard from '@/components/features/InviteCard';

export const metadata: Metadata = { title: 'Invite friends — Join Jamii' };

export default function InviteFriendsPage() {
  return (
    <div className="container mx-auto max-w-2xl px-4 py-8 space-y-6">
      <h1 className="text-display text-3xl font-bold text-[var(--clay)]">Invite friends</h1>
      <InviteCard />
    </div>
  );
}
