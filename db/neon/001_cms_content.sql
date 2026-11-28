-- Admin CMS content on Neon. `src/lib/cms/store.ts` runs the same statement on
-- first use, so applying this by hand is optional.
create table if not exists cms_content (
  key text primary key,        -- 'hero' | 'profile' | 'gallery' | 'pricing' | 'blocks'
  data jsonb not null,         -- validated by contentSchema in src/lib/cms/types.ts
  updated_at timestamptz not null default now()
);
