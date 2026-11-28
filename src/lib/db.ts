import 'server-only';
import postgres from 'postgres';

/**
 * The one Neon Postgres client (`DATABASE_URL`). CMS content and orders both
 * live here. Tables are created on first use, so a fresh database needs no
 * manual migration (the same DDL is in `db/neon/` for reference).
 */

export type Sql = ReturnType<typeof postgres>;
let client: Sql | null = null;
let ready: Promise<void> | null = null;

export function dbConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function sql(): Sql {
  if (client) return client;
  const url = process.env.DATABASE_URL!.trim();
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  client = postgres(url, {
    ssl: local ? false : 'require',
    // Serverless: one short-lived connection per instance is plenty.
    max: 1,
    idle_timeout: 20,
    connect_timeout: 8,
    prepare: false,
    onnotice: () => {},
  });
  return client;
}

const SCHEMA = `
create table if not exists cms_content (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists order_requests (
  id uuid primary key default gen_random_uuid(),
  public_id text unique not null,
  site text not null,
  status text not null default 'new',
  client_name text not null,
  client_email text null,
  contact_method text not null default '',
  contact_value text not null default '',
  package_slug text null,
  package_snapshot jsonb not null default '{}'::jsonb,
  brief jsonb not null default '{}'::jsonb,
  brief_hash text not null,
  source text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists order_requests_site_created_idx on order_requests(site, created_at desc);
create table if not exists order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references order_requests(id) on delete cascade,
  event_type text not null,
  from_status text null,
  to_status text null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists email_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references order_requests(id) on delete set null,
  site text not null,
  email_type text not null,
  recipient text not null,
  status text not null,
  provider_message_id text null,
  error_message text null,
  created_at timestamptz not null default now(),
  sent_at timestamptz null
);`;

/** Creates every table once per instance; a failure is retried on the next call. */
export function ensureSchema(): Promise<void> {
  if (!ready) {
    ready = sql().unsafe(SCHEMA).then(() => undefined);
    ready.catch(() => {
      ready = null;
    });
  }
  return ready;
}
