export const dynamic = 'force-dynamic';

import { after, NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listBusinesses, reviewBusiness, type BusinessStatus } from '@/lib/db/business';
import { notify } from '@/lib/notifications';

async function requireAdmin() {
  const auth = await getAuthenticatedUser();
  if (!auth) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!auth.profile.is_admin) return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  return { auth };
}

const STATUSES: BusinessStatus[] = ['pending', 'approved', 'rejected', 'suspended'];

export async function GET(request: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  const raw = request.nextUrl.searchParams.get('status') as BusinessStatus | null;
  const status = raw && STATUSES.includes(raw) ? raw : undefined;
  return NextResponse.json({ businesses: await listBusinesses(status) });
}

const reviewSchema = z.object({
  profile_id: z.string().uuid(),
  decision: z.enum(['approve', 'reject', 'suspend']),
  note: z.string().trim().max(500).optional().nullable(),
});

const MESSAGES = {
  approve: { title: 'Your business account is approved', body: 'You can now post, list and receive enquiries as a business.' },
  reject: { title: 'Your business application needs changes', body: 'See the note from our team on your business page.' },
  suspend: { title: 'Your business account is suspended', body: 'Contact us to find out more.' },
} as const;

export async function PATCH(request: Request) {
  const { auth, error } = await requireAdmin();
  if (error) return error;
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  const { profile_id, decision, note } = parsed.data;

  const business = await reviewBusiness(profile_id, decision, auth.profile.id, note || null);
  if (!business) return NextResponse.json({ error: 'That application isn’t in a state for this decision.' }, { status: 409 });

  after(() => notify(profile_id, { category: 'system', type: `business_${decision}`, ...MESSAGES[decision], url: '/business' }));
  return NextResponse.json({ business });
}
