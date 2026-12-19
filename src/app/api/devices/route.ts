export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { registerDevice, unregisterDevice } from '@/lib/db/push';

const token = z.string().regex(/^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,200}\]$/, 'Not an Expo push token');
const registerSchema = z.object({ token, platform: z.enum(['ios', 'android']) });
const removeSchema = z.object({ token });

/** The mobile app registers the phone it's running on, to receive push notifications. */
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });

  await registerDevice(auth.profile.id, parsed.data.token, parsed.data.platform);
  return NextResponse.json({ registered: true });
}

/** On sign-out the app removes the phone, so the next person to use it gets no one else's alerts. */
export async function DELETE(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = removeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });

  await unregisterDevice(auth.profile.id, parsed.data.token);
  return NextResponse.json({ removed: true });
}
