import { NextResponse } from 'next/server';
import { currentAdmin } from '@/lib/adminAuth';
import { MEDIA_TYPES, putMedia } from '@/lib/cms/media';

export const runtime = 'nodejs';

/** Vercel caps request bodies at ~4.5 MB; stay under it. */
const MAX_BYTES = 4 * 1024 * 1024;

/**
 * multipart/form-data with up to three parts: `sm`, `lg` (WebP/JPEG made in the
 * browser after cropping) and optionally `orig`. GIFs are sent once as `orig`
 * and reused for every size, since re-encoding would drop the animation.
 */
export async function POST(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ ok: false }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: 'Upload tidak terbaca.' }, { status: 400 });
  }

  const out: Partial<Record<'sm' | 'lg' | 'orig', string>> = {};
  let total = 0;
  try {
    for (const variant of ['sm', 'lg', 'orig'] as const) {
      const file = form.get(variant);
      if (!(file instanceof File)) continue;
      if (!MEDIA_TYPES[file.type]) {
        return NextResponse.json({ ok: false, error: `Format ${file.type || 'ini'} tidak didukung. Pakai JPG, PNG, WebP atau GIF.` }, { status: 415 });
      }
      total += file.size;
      if (total > MAX_BYTES) {
        return NextResponse.json({ ok: false, error: 'File terlalu besar (maks 4 MB). Untuk GIF, kecilkan dulu ukurannya.' }, { status: 413 });
      }
      out[variant] = await putMedia(new Uint8Array(await file.arrayBuffer()), file.type, variant);
    }
  } catch (error) {
    console.error('[upload] failed', { error: String(error) });
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'Upload gagal.' }, { status: 500 });
  }

  const any = out.lg ?? out.orig ?? out.sm;
  if (!any) return NextResponse.json({ ok: false, error: 'Tidak ada file.' }, { status: 400 });
  const gif = form.get('orig') instanceof File && (form.get('orig') as File).type === 'image/gif';
  return NextResponse.json({
    ok: true,
    image: { sm: out.sm ?? any, lg: out.lg ?? any, original: out.orig, ...(gif ? { gif: true } : {}) },
  });
}
