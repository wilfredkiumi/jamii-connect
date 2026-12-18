export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getDashboardStats } from '@/lib/db/stats';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json(await getDashboardStats(auth.profile.id));
}
