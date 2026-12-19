export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { handleDelete, handleUpdate } from '@/lib/api/content-routes';
import { serviceUpdateSchema } from '@/lib/validation/schemas';
import { getServiceWithProvider } from '@/lib/db/services';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { UUID } from '@/lib/api/content-routes';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const record = UUID.test(id) ? await getServiceWithProvider(id) : null;
  if (!record) {
    return NextResponse.json({ error: 'Service not found' }, { status: 404 });
  }
  // A paused listing is only visible to its owner (and moderators).
  if (!record.is_active) {
    const auth = await getAuthenticatedUser();
    if (!auth || (auth.profile.id !== record.provider_id && !auth.profile.is_admin)) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 });
    }
  }
  return NextResponse.json(record);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleUpdate('service', id, request, serviceUpdateSchema);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleDelete('service', id);
}
