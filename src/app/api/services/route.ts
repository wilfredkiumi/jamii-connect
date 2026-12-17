export const dynamic = 'force-dynamic';

import { pageLimit, pageOffset } from '@/lib/api/pagination';
import { NextRequest, NextResponse } from 'next/server';
import { listServices, createService } from '@/lib/db/services';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const services = await listServices({
    limit: pageLimit(searchParams.get('limit')),
    offset: pageOffset(searchParams.get('offset')),
    q: searchParams.get('q') || undefined,
    country: searchParams.get('country') || undefined,
    category: searchParams.get('category') || undefined,
    location: searchParams.get('location') || undefined,
    is_verified: searchParams.get('verified') === 'true' ? true : undefined,
  });

  return NextResponse.json(services);
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const data = await request.json();
  const service = await createService({ ...data, provider_id: auth.profile.id });
  return NextResponse.json(service, { status: 201 });
}
