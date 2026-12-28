import { getDirectoryPages, type DirectoryPages } from '@/lib/directory';
import { buildLlmsTxt } from '@/lib/llms-txt';

// Shop towns and counts change, so build it on request.
export const dynamic = 'force-dynamic';

export async function GET() {
  let directory: DirectoryPages | null = null;
  try {
    directory = await getDirectoryPages();
  } catch (error) {
    // The fixed pages are still worth serving if the database is unreachable.
    console.error('llms.txt: could not load the directory', error);
  }
  return new Response(buildLlmsTxt(directory), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': directory ? 'public, s-maxage=3600' : 'no-store',
    },
  });
}
