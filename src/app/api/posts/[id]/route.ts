export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { handleDelete, handleUpdate } from '@/lib/api/content-routes';
import { postUpdateSchema } from '@/lib/validation/schemas';
import { getPost } from '@/lib/db/posts';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await getAuthenticatedUser();
  const post = await getPost(id, auth?.profile.id);
  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }
  return NextResponse.json(post);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleUpdate('post', id, request, postUpdateSchema);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleDelete('post', id);
}
