export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { isUuid } from '@/lib/db';
import { getApprovedBusiness } from '@/lib/db/business';

/** An approved business's public details (404 for members and unapproved applications). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const business = await getApprovedBusiness(id);
  if (!business) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(business);
}
