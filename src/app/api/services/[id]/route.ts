export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { handleDelete, handleUpdate } from '@/lib/api/content-routes';
import { serviceUpdateSchema } from '@/lib/validation/schemas';
import { getService } from '@/lib/db/services';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const record = await getService(id);
  if (!record) {
    return NextResponse.json({ error: 'Service not found' }, { status: 404 });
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
