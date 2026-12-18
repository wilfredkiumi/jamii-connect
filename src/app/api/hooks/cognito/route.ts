export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isValidHookSecret } from '@/lib/auth/hook-secret';
import { createProfile, getProfileBySub, relinkProfileByEmail } from '@/lib/db/profiles';

const payloadSchema = z.object({
  sub: z.string().min(1).max(128),
  email: z.string().email().max(320),
  name: z.string().max(200).optional(),
  emailVerified: z.boolean(),
});

/**
 * Called by the Cognito Post Confirmation Lambda as soon as a member confirms
 * their sign-up code, so their profile exists before their first sign-in.
 * Idempotent: the sign-in path in verify-token.ts still creates the row if
 * this call never arrived.
 */
export async function POST(request: Request) {
  if (!isValidHookSecret(request.headers.get('x-jamii-hook-secret'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }
  const { sub, email, name, emailVerified } = parsed.data;

  const existing = await getProfileBySub(sub);
  if (existing) return NextResponse.json({ profileId: existing.id, created: false });

  if (emailVerified) {
    const relinked = await relinkProfileByEmail(email, sub);
    if (relinked) return NextResponse.json({ profileId: relinked.id, created: false });
  }

  const profile = await createProfile({ cognito_sub: sub, email, full_name: name || undefined });
  return NextResponse.json({ profileId: profile.id, created: true });
}
