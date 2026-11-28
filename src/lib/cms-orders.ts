import 'server-only';
import * as crypto from 'node:crypto';
import { dbConfigured, ensureSchema, sql } from './db';
import { SITE_KEY } from './server-env';

function clean(v: unknown) { return String(v ?? '').trim(); }
function publicId() { return `${SITE_KEY}-${crypto.randomBytes(5).toString('hex')}`; }
function briefHash(brief: unknown) { return crypto.createHash('sha256').update(JSON.stringify(brief)).digest('hex'); }

export async function createCmsOrder(input: Record<string, unknown>) {
  const name = clean(input.name || input.client_name || input.handle);
  const email = clean(input.email || input.client_email);
  const contact = clean(input.contact || input.contact_value || input.contactLink || input.contactHandle);
  const contactMethod = clean(input.preferredContact || input.contact_method || input.mode || 'website');
  const packageSlug = clean(input.package_slug || input.commissionStyle || input.type || input.mode || 'custom');
  const source = clean(input.source || 'website');
  const brief = { ...input, email: email ? '[stored-private]' : '', client_email: undefined };
  if (!name || !contact || (!clean(input.brief) && !clean(input.characterDescription) && !clean(input.notes) && !clean(input.description))) {
    return { ok: false as const, error: 'Missing required order fields.' };
  }
  if (!dbConfigured()) return { ok: true as const, persisted: false, publicId: '', reason: 'DATABASE_URL not configured' };
  try {
    await ensureSchema();
    const db = sql();
    const [data] = await db<{ id: string; public_id: string; status: string; created_at: Date }[]>`
      insert into order_requests (public_id, site, status, client_name, client_email, contact_method, contact_value,
        package_slug, package_snapshot, brief, brief_hash, source)
      values (${publicId()}, ${SITE_KEY}, 'new', ${name}, ${email || null}, ${contactMethod}, ${contact},
        ${packageSlug}, ${db.json({ packageSlug })}, ${db.json(JSON.parse(JSON.stringify(brief)))}, ${briefHash(brief)}, ${source})
      returning id, public_id, status, created_at`;
    await db`insert into order_events (order_id, event_type, to_status, metadata)
      values (${data.id}, 'created', 'new', ${db.json({ source })})`.catch((e) => console.error('[orders] event insert failed', String(e)));
    return { ok: true as const, persisted: true, order: data };
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
  }
}

export type CmsOrderSummary = {
  id: string;
  public_id: string;
  status: string;
  client_name: string;
  contact_method: string;
  package_slug: string | null;
  created_at: string;
  updated_at: string;
};

export async function listCmsOrders(limit = 50) {
  const empty: CmsOrderSummary[] = [];
  if (!dbConfigured()) return { ok: false as const, error: 'Database belum diset (DATABASE_URL).', orders: empty };
  try {
    await ensureSchema();
    const rows = await sql()<CmsOrderSummary[]>`
      select id, public_id, status, client_name, contact_method, package_slug,
        to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as created_at,
        to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as updated_at
      from order_requests where site = ${SITE_KEY} order by created_at desc limit ${limit}`;
    return { ok: true as const, orders: [...rows] };
  } catch (e) {
    console.error('[orders] list failed', String(e));
    return { ok: false as const, error: 'Gagal membaca order dari database.', orders: empty };
  }
}

export async function getPublicOrder(publicId: string) {
  if (!dbConfigured()) return null;
  try {
    await ensureSchema();
    const [row] = await sql()`select public_id, status, package_slug, created_at, updated_at
      from order_requests where site = ${SITE_KEY} and public_id = ${publicId} limit 1`;
    return row ?? null;
  } catch {
    return null;
  }
}
