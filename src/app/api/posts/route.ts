export const dynamic = 'force-dynamic';

import { pageLimit, pageOffset } from '@/lib/api/pagination';
import { parseBody, postCreateSchema } from '@/lib/validation/schemas';
import { NextRequest, NextResponse } from 'next/server';
import { listPosts, createPost } from '@/lib/db/posts';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const posts = await listPosts({
    limit: pageLimit(searchParams.get('limit')),
    offset: pageOffset(searchParams.get('offset')),
    user_id: searchParams.get('user_id') || undefined,
    q: searchParams.get('q') || searchParams.get('tag') || undefined,
  });

  return NextResponse.json(posts);
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = await parseBody(request, postCreateSchema);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const post = await createPost({
    content: parsed.data.content,
    image_url: parsed.data.image_url ?? undefined,
    tags: parsed.data.tags,
    user_id: auth.profile.id,
  });
  return NextResponse.json(post, { status: 201 });
}
