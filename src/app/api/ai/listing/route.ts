export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { aiEnabled } from '@/lib/ai/bedrock';
import { allowAiCall } from '@/lib/ai/limits';
import { draftListing, type ListingKind } from '@/lib/ai/writer';

const KINDS: ListingKind[] = ['job', 'event', 'service'];

// Turns rough notes into a well-written job, event or service listing.
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!aiEnabled()) return NextResponse.json({ error: 'The writing helper isn’t switched on yet.' }, { status: 503 });
  if (!allowAiCall(auth.profile.id)) return NextResponse.json({ error: 'Too many requests. Try again in a while.' }, { status: 429 });

  const body = await request.json().catch(() => ({}));
  const kind = KINDS.includes(body.kind) ? (body.kind as ListingKind) : null;
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 3000) : '';
  if (!kind) return NextResponse.json({ error: 'Invalid listing type' }, { status: 400 });
  if (notes.length < 15) return NextResponse.json({ error: 'Add a few more details first.' }, { status: 400 });

  // Fields the member already filled in, so the draft stays consistent with them.
  const context: Record<string, unknown> = {};
  if (body.context && typeof body.context === 'object') {
    for (const [k, v] of Object.entries(body.context as Record<string, unknown>).slice(0, 20)) {
      if (typeof v === 'string' && v.trim()) context[k] = v.trim().slice(0, 300);
      else if (typeof v === 'number' || typeof v === 'boolean') context[k] = v;
    }
  }

  const draft = await draftListing(kind, notes, context);
  if (!draft) return NextResponse.json({ error: 'We couldn’t write that just now. Try again.' }, { status: 502 });

  return NextResponse.json({
    title: draft.title.slice(0, 120),
    description: draft.description.slice(0, 4000),
    tags: draft.tags.slice(0, 6).map((t) => t.slice(0, 40)),
    requirements: kind === 'job' ? draft.requirements.slice(0, 8).map((r) => r.slice(0, 200)) : [],
    benefits: kind === 'job' ? draft.benefits.slice(0, 8).map((r) => r.slice(0, 200)) : [],
  });
}
