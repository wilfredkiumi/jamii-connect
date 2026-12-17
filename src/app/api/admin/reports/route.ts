export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { listReports, resolveReport } from '@/lib/db/moderation';
import { parseBody } from '@/lib/validation/schemas';

async function requireAdmin() {
  const auth = await getAuthenticatedUser();
  if (!auth) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!auth.profile.is_admin) return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  return { auth };
}

export async function GET(request: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  const status = request.nextUrl.searchParams.get('status');
  const valid = status === 'actioned' || status === 'dismissed' ? status : 'open';
  return NextResponse.json(await listReports(valid));
}

const resolveSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['actioned', 'dismissed']),
});

/** Close a report. To remove the content itself, the moderator calls DELETE on the item. */
export async function PATCH(request: Request) {
  const { auth, error } = await requireAdmin();
  if (error) return error;
  const parsed = await parseBody(request, resolveSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const report = await resolveReport(parsed.data.id, parsed.data.status, auth.profile.id);
  if (!report) return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  return NextResponse.json(report);
}
