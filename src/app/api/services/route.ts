export const dynamic = 'force-dynamic';

import { pageLimit, pageOffset } from '@/lib/api/pagination';
import { parseBody, serviceCreateSchema } from '@/lib/validation/schemas';
import { NextRequest, NextResponse } from 'next/server';
import { listServices, createService } from '@/lib/db/services';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { flagForReview, refusal, screenContent } from '@/lib/ai/moderation';
import { requireDiasporaLister } from '@/lib/trust/guard';
import { refreshShopPages } from '@/lib/shop-pages';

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
  const limited = await requireDiasporaLister(auth.profile, 'list services');
  if (limited) return limited;

  const parsed = await parseBody(request, serviceCreateSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const d = parsed.data;
  const screen = await screenContent('service listing', `${d.service_name}\n\n${d.description}\n${d.website ?? ''}`);
  const blocked = refusal(screen);
  if (blocked) return blocked;
  const service = await createService({
    ...d,
    country: d.country ?? null,
    contact_phone: d.contact_phone ?? null,
    contact_email: d.contact_email ?? null,
    website: d.website ?? null,
    location: d.location ?? null,
    pricing_amount: d.pricing_amount ?? null,
    is_featured: false,
    featured_until: null,
    provider_id: auth.profile.id,
  });
  refreshShopPages();
  await flagForReview(screen, 'service', service.id);
  return NextResponse.json(service, { status: 201 });
}
