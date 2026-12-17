export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { parseBody, profileUpdateSchema } from '@/lib/validation/schemas';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { updateProfile, getProfileWithStats } from '@/lib/db/profiles';

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Re-read with counts rather than returning the cached auth lookup.
  const profile = await getProfileWithStats(auth.cognitoSub);
  return NextResponse.json(profile ?? auth.profile);
}

export async function PATCH(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = await parseBody(request, profileUpdateSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const profile = await updateProfile(auth.profile.cognito_sub, parsed.data);
  return NextResponse.json(profile);
}
