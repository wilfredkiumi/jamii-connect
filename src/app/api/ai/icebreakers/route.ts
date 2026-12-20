export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { aiEnabled } from '@/lib/ai/bedrock';
import { allowAiCall } from '@/lib/ai/limits';
import { draftIcebreakers } from '@/lib/ai/writer';
import { isUuid } from '@/lib/db';
import { getMemberProfile } from '@/lib/db/profiles';

// Suggests notes to send with a connection request to one member.
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!aiEnabled()) return NextResponse.json({ error: 'Message suggestions aren’t switched on yet.' }, { status: 503 });
  if (!allowAiCall(auth.profile.id)) return NextResponse.json({ error: 'Too many requests. Try again in a while.' }, { status: 429 });

  const body = await request.json().catch(() => ({}));
  const personId = typeof body.person_id === 'string' ? body.person_id : '';
  if (!isUuid(personId) || personId === auth.profile.id) {
    return NextResponse.json({ error: 'Invalid member' }, { status: 400 });
  }

  // Public profiles only: a private profile is never sent to the model.
  const them = await getMemberProfile(personId, null);
  if (!them) return NextResponse.json({ error: 'Member not found' }, { status: 404 });

  const me = auth.profile;
  const pick = (p: typeof me | NonNullable<typeof them>) => ({
    full_name: p.full_name,
    profession: p.profession,
    location: p.location,
    country: p.country,
    heritage_countries: p.heritage_countries,
    interests: p.interests,
    skills: p.skills,
    is_mentor: p.is_mentor,
    is_seeking_mentorship: p.is_seeking_mentorship,
    bio: p.bio?.slice(0, 400),
  });

  const result = await draftIcebreakers(pick(me), pick(them));
  if (!result) return NextResponse.json({ error: 'We couldn’t suggest anything just now. Try again.' }, { status: 502 });

  return NextResponse.json({ messages: result.messages.slice(0, 3).map((m) => m.slice(0, 500)) });
}
