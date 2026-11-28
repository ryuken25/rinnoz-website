import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { currentAdmin } from '@/lib/adminAuth';
import { cmsConfigured, getContent, resetSection, saveSection } from '@/lib/cms/store';
import { mediaConfigured } from '@/lib/cms/media';
import { CONTENT_SECTIONS, contentSchema, defaultContent, type ContentSection } from '@/lib/cms/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await currentAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  const { content, source, updatedAt } = await getContent();
  return NextResponse.json(
    { ok: true, content, source, updatedAt, dbConfigured: cmsConfigured(), mediaConfigured: mediaConfigured() },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

/** Body: `{ section, data }` to save one section, or `{ section, reset: true }` to restore its default. */
export async function PUT(req: Request) {
  if (!(await currentAdmin())) return NextResponse.json({ ok: false }, { status: 401 });

  let body: { section?: string; data?: unknown; reset?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Bad request' }, { status: 400 });
  }
  const section = body.section as ContentSection;
  if (!CONTENT_SECTIONS.includes(section)) {
    return NextResponse.json({ ok: false, error: 'Unknown section' }, { status: 400 });
  }

  try {
    if (body.reset) {
      await resetSection(section);
    } else {
      const parsed = contentSchema.shape[section].safeParse(body.data);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        return NextResponse.json(
          { ok: false, error: `${issue?.path.join('.') || section}: ${issue?.message ?? 'tidak valid'}` },
          { status: 400 },
        );
      }
      if (section === 'pricing') {
        // Styles and crops are fixed (the order form and API depend on them); only
        // prices, blurbs and images are editable.
        const def = defaultContent().pricing;
        const p = parsed.data as typeof def;
        const same = (['Chibi', 'Anime'] as const).every((s) => p[s].every((t, i) => t.type === def[s][i].type));
        if (!same) return NextResponse.json({ ok: false, error: 'Urutan tier tidak boleh diubah.' }, { status: 400 });
      }
      await saveSection(section, parsed.data as never);
    }
  } catch (error) {
    console.error('[cms] save failed', { section, error: String(error) });
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'Gagal menyimpan.' }, { status: 500 });
  }

  revalidatePath('/');
  const { content, updatedAt } = await getContent();
  return NextResponse.json({ ok: true, content, updatedAt });
}
