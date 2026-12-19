export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import { handleDelete } from '@/lib/api/content-routes';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleDelete('photo', id);
}
