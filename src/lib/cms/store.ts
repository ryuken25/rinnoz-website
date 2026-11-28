import 'server-only';
import { dbConfigured, ensureSchema as ensureTable, sql } from '../db';
import { contentSchema, defaultContent, type ContentSection, type SiteContent } from './types';

/**
 * CMS storage on Neon Postgres (`DATABASE_URL`), one JSONB row per section in
 * `cms_content`. The table is created on first use, so a fresh Neon database
 * needs no manual migration (the same DDL is in `db/neon/001_cms_content.sql`
 * for reference).
 *
 * Reads never throw: any failure falls back to the bundled defaults, so the
 * public site renders identically with the database down. Writes do throw, so
 * the admin sees the error.
 */

export function cmsConfigured() {
  return dbConfigured();
}

/** Merge stored sections over the defaults, dropping any section that no longer validates. */
function merge(rows: { key: string; data: unknown }[]): SiteContent {
  const content = defaultContent();
  const shape = contentSchema.shape;
  for (const row of rows) {
    if (!(row.key in shape)) continue;
    const key = row.key as ContentSection;
    const parsed = shape[key].safeParse(row.data);
    if (parsed.success) {
      (content as Record<ContentSection, unknown>)[key] = parsed.data;
    } else {
      console.error('[cms] stored section failed validation, using default', { key });
    }
  }
  return content;
}

export async function getContent(): Promise<{ content: SiteContent; source: 'db' | 'default'; updatedAt?: string }> {
  if (!cmsConfigured()) return { content: defaultContent(), source: 'default' };
  try {
    await ensureTable();
    const rows = await sql()<{ key: string; data: unknown; updated_at: Date }[]>`select key, data, updated_at from cms_content`;
    const latest = rows.reduce<Date | null>((m, r) => (!m || r.updated_at > m ? r.updated_at : m), null);
    return { content: merge(rows), source: 'db', updatedAt: latest?.toISOString() };
  } catch (error) {
    console.error('[cms] read failed, using defaults', { error: String(error) });
    return { content: defaultContent(), source: 'default' };
  }
}

export async function saveSection<K extends ContentSection>(key: K, data: SiteContent[K]): Promise<void> {
  if (!cmsConfigured()) throw new Error('DATABASE_URL belum diset, perubahan tidak bisa disimpan.');
  await ensureTable();
  await sql()`
    insert into cms_content (key, data, updated_at)
    values (${key}, ${sql().json(data as never)}, now())
    on conflict (key) do update set data = excluded.data, updated_at = now()`;
}

export async function resetSection(key: ContentSection): Promise<void> {
  if (!cmsConfigured()) throw new Error('DATABASE_URL belum diset.');
  await ensureTable();
  await sql()`delete from cms_content where key = ${key}`;
}
