export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { handleDelete, handleUpdate } from '@/lib/api/content-routes';
import { eventUpdateSchema } from '@/lib/validation/schemas';
import { getEvent } from '@/lib/db/events';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  // Signed-in readers also learn whether they're going.
  const auth = await getAuthenticatedUser().catch(() => null);
  const record = await getEvent(id, auth?.profile.id);
  if (!record) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }
  return NextResponse.json(record);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleUpdate('event', id, request, eventUpdateSchema);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleDelete('event', id);
}
