import { getMedia } from '@/lib/cms/media';

export const runtime = 'nodejs';

/**
 * Serves uploaded images from Vercel Blob or R2. Keys are content hashes, so responses are
 * immutable and the CDN keeps them after the first hit.
 */
export async function GET(_req: Request, { params }: { params: { key: string } }) {
  const media = await getMedia(params.key);
  if (!media) return new Response('Not found', { status: 404 });
  const headers: Record<string, string> = {
    'Content-Type': media.type,
    'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  };
  if (media.length) headers['Content-Length'] = media.length;
  return new Response(media.body as BodyInit, { headers });
}
