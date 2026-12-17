export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { exportAccountData } from '@/lib/db/account';

/** Download everything held about the signed-in member as JSON (UK GDPR Articles 15 and 20). */
export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const data = await exportAccountData(auth.profile.id);
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="jamii-connect-data-${date}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
