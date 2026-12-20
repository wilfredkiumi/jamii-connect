export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { aiEnabled } from '@/lib/ai/bedrock';
import { allowAiCall } from '@/lib/ai/limits';
import { draftBio } from '@/lib/ai/writer';

// Turns a few rough lines into bio drafts for the member to pick from.
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!aiEnabled()) return NextResponse.json({ error: 'The writing helper isn’t switched on yet.' }, { status: 503 });
  if (!allowAiCall(auth.profile.id)) return NextResponse.json({ error: 'Too many requests. Try again in a while.' }, { status: 429 });

  const body = await request.json().catch(() => ({}));
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 1000) : '';
  if (notes.length < 10) return NextResponse.json({ error: 'Tell us a little about yourself first.' }, { status: 400 });

  const p = auth.profile;
  const draft = await draftBio({
    notes,
    full_name: p.full_name,
    profession: p.profession,
    company: p.company,
    location: p.location,
    heritage_countries: p.heritage_countries,
    interests: p.interests,
    skills: p.skills,
    looking_for: p.looking_for,
  });
  if (!draft) return NextResponse.json({ error: 'We couldn’t write that just now. Try again.' }, { status: 502 });

  return NextResponse.json({
    bios: draft.bios.slice(0, 3).map((b) => b.slice(0, 600)),
    suggested_interests: draft.suggested_interests.slice(0, 6).map((s) => s.slice(0, 40)),
    suggested_skills: draft.suggested_skills.slice(0, 6).map((s) => s.slice(0, 40)),
  });
}
