export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getRecommendations } from '@/lib/recommendations';

// People, events, forum topics and jobs picked for the signed-in member.
export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const recs = await getRecommendations(auth.profile);
    return NextResponse.json(recs);
  } catch (err) {
    console.error('[recommendations] failed:', err);
    return NextResponse.json({ error: 'Could not load recommendations' }, { status: 500 });
  }
}
