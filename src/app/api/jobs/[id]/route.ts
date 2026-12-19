export const dynamic = 'force-dynamic';

import { after, NextRequest, NextResponse } from 'next/server';
import { handleDelete, handleUpdate } from '@/lib/api/content-routes';
import { jobUpdateSchema } from '@/lib/validation/schemas';
import { getJob, incrementJobViews } from '@/lib/db/jobs';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const record = await getJob(id);
  if (!record) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }
  // Only the public job page counts a view (?view=1), not edit or listing screens.
  if (new URL(request.url).searchParams.get('view') === '1') {
    after(() => incrementJobViews(id).catch((err) => console.error('Failed to count job view:', err)));
    return NextResponse.json({ ...record, views_count: record.views_count + 1 });
  }
  return NextResponse.json(record);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleUpdate('job', id, request, jobUpdateSchema);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleDelete('job', id);
}
