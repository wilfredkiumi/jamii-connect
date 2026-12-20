export const dynamic = 'force-dynamic';

import { after, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listAdminIds, submitForReview } from '@/lib/db/business';
import { notify } from '@/lib/notifications';

/** Sends a verified application to the Join Jamii team for approval. */
export async function POST() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const business = await submitForReview(auth.profile.id);
  if (!business) {
    return NextResponse.json({ error: 'Verify your work email before submitting.' }, { status: 400 });
  }
  after(async () => {
    for (const adminId of await listAdminIds()) {
      await notify(adminId, {
        category: 'system',
        type: 'business_application',
        actorId: auth.profile.id,
        title: `Business to review: ${business.company_name}`,
        body: `${business.domain} · ${business.category}`,
        url: '/admin/businesses',
      });
    }
  });
  return NextResponse.json({ business });
}
