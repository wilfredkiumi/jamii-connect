export const dynamic = 'force-dynamic';

import { NextRequest } from 'next/server';
import { handleDelete } from '@/lib/api/content-routes';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  const { postId } = await params;
  return handleDelete('forum_post', postId);
}
