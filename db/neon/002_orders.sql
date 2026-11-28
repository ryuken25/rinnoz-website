-- Orders on Neon (same DDL that src/lib/db.ts runs on first use).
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
);
