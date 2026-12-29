# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # next dev
npm run build    # next build — must pass clean before shipping
npm run lint     # next lint
npm start        # next start (after build)
```

No test framework is installed — no test runner, no `test` script, no spec files, so "run a single test" does not apply. (`@playwright/test` appears in `package-lock.json` only as an optional peer dep of `next`; it is not installed.) The only automated gates are `npm run lint` and the typecheck inside `npm run build` — `tsconfig.json` sets `strict: true` with no `ignoreBuildErrors`, so a type error fails the build. Never report that tests pass.

### Install gotcha (will bite you first)

The committed `package-lock.json` resolved all 444 packages to `http://mirrors.tencentyun.com/npm/…`, a Tencent Cloud mirror unreachable outside that network, so `npm install` failed with `ENOTFOUND`. Passing `--registry` does **not** help — npm honours the `resolved` URLs baked into the lockfile. The fix, already applied to the working tree but worth knowing if the lockfile is ever regenerated from an unlucky environment:

```bash
sed -i 's#http://mirrors\.tencentyun\.com/npm/#https://registry.npmjs.org/#g' package-lock.json
npm install
```

### Do not run builds concurrently

Two `next build` processes sharing one `.next` directory corrupt each other's output on Windows. The failure is confusing rather than obvious: the build reports success and prints a route table, but `.next/BUILD_ID` ends up empty and `.next/server/chunks/vendor-chunks/` is missing, so `next start` then dies with `Cannot find module './chunks/vendor-chunks/next.js'` and every route 500s. `rm -rf .next` also fails with a file lock while the other process is alive. If you see that, stop every stray `node` process, `rm -rf .next`, and rebuild once.

## Architecture

### One page, eight anchors

`src/app/page.tsx` is the entire public site — an async Server Component (it loads CMS content, see below) composing the sections in fixed order inside `<SiteShell>`. There is no routing between sections; navigation is pure hash anchors. The only other pages are `/admin` and `/admin/login`.

Canonical section IDs, in default render order: `top` (`Hero`), `gallery` (`GalleryWithLightbox`), `terms`, `pricing` (`PricingWithOrder`), `process`, `faq`, `order` (`OrderSection`), `socials`. The hero is always first; the rest render in the order stored in CMS section `layout` (`SECTION_IDS` / `layoutSchema` in `cms/types.ts`, admin tab "Urutan section"), via the `SECTIONS` map in `page.tsx`. The default puts the ToS before the price list.

Navbar links and footer page links are derived from `content.layout.order` (navbar drops `socials`, footer drops `order`), so they always match the page. Each section owns its band class and uses `.wrap` + `SectionHeading`.

Hash aliases live in **one place**: `HASH_ALIASES` in `src/hooks/useHashScrollOffset.ts`, applied on cold load *and* on every `hashchange`, via `replaceState` so the Back button does not collect redirect entries. It covers both the pre-redesign ids (`#home` → `#top`, `#artworks`/`#artworks-browse`/`#artworks-story-stage` → `#gallery`) and the older Carrd ones (`#termsofservice` → `#terms`, `#form` → `#order`, `#pricelist` → `#pricing`). There is deliberately no inline redirect script in `page.tsx` any more — the old one ran only at parse time and pushed a history entry per rewrite.

### Theme system

Night is the default; light is opt-in. `src/theme/ThemeProvider.tsx` owns the state, persists to `localStorage['rinnoz-theme']`, and writes `data-theme` on `documentElement`. An inline script in `layout.tsx` applies the stored theme **before first paint**; without it, every reload flashes night before switching to light.

The visual theme is "violet hour" (Dec 2026), taken from the artist's Carrd (rinnozuki.carrd.co): deep purple, the pale lemon of its moon and buttons, orchid pink accents. Light mode is pale lilac. The owner tried a green palette first and asked for purple, so keep it purple; flat colour only, no purple gradients. Headings use Grenze Gotisch (`--font-gotisch`, `.h-display`/`font-display`), everything else Schibsted Grotesk; small titles (process steps, estimator, desktop menu) stay sans on purpose because blackletter gets hard to read below ~1.5rem. Cormorant (`--font-serif`) is only loaded for admin canvas layers that use it.

Colour tokens live in `globals.css`, hex with the OKLCH source next to each value: `:root` for night, `[data-theme="light"]` for light. `tailwind.config.ts` only aliases them. **Change colours in `globals.css`, not in the Tailwind config.**

Sections are full-width colour bands, not cards. A band restates the whole token set on its element, so children use the same class names everywhere: `.band` (canvas), `.band-raised` (FAQ), `.band-flip` (terms and order; lemon paper at night, deep purple by day), `.band-lilac` (pricing), `.paper` (the lemon card inside lilac). Shape rule: full circles for moon things, corners bitten out like an apothecary label for primary buttons and the price card (`.btn-spell`, `.notched`), 6px corners for pictures. No gradients, glows or starfield.

Small controls come from the same world, because the owner rejects default-looking ones: one-of-many choices are moons without a box (`.choice` in `.choices`, dark until picked, then full), text inputs are lines to write on (`.field`, the textarea is ruled), the second button is only underlined text (`.btn-quiet`), the FAQ markers and the theme toggle are `.phase` moons, slideshow and lightbox arrows are crescents, and native selects get a crescent instead of the browser arrow. The phone menu button is the word "Menu". `/admin` uses ruled sections (`.admin-desk .grimoire`), not cards. Do not bring back outlined pills or shadows.

**Tailwind alpha modifiers do not work on these tokens.** `bg-soft/50`, `text-ink/70`, `border-accent/40` fail *silently*: the token value is a bare `var(--soft)` rather than the `<alpha-value>` form, so Tailwind drops the alpha and emits it fully opaque. Use a different token. Alpha over real Tailwind palette colours (`text-white/60`) is fine.

### Scroll offset: three overlapping systems

Anchor landing position is governed by three mechanisms that must stay in sync:

1. **CSS** — `globals.css`. `--nav-height` / `--anchor-gap` feed `html{scroll-padding-top}` and `[id]{scroll-margin-top}`. `:root` also sets `scroll-behavior:smooth`.
2. **Measurement** — `useNavHeight.ts` (`useLayoutEffect` + `ResizeObserver`) measures `[data-site-navbar]` and writes `--nav-height` as an inline style on `documentElement`, which overrides the CSS media-query values.
3. **JS** — `scrollToSection.ts` recomputes the target manually and uses `history.pushState`, which does not fire `hashchange`.

`useHashScrollOffset.ts` is the safety net: a `[50, 180, 420, 800, 1200]ms` correction ladder plus `hashchange` and `load`. It scrolls with `behavior: 'instant'` — `'auto'` defers to the CSS `scroll-behavior: smooth` and turns the ladder into five animations interrupting each other. Its effect has **no dependencies** on purpose: re-running it on locale or theme change would yank a reading visitor back to whatever hash is still in the URL.

Both hooks mount exactly once, in `SiteShell`.

`useNavHeight` finds the navbar by the `[data-site-navbar]` attribute on `Navbar.tsx`. That attribute is load-bearing: remove or rename it and every anchor on the site lands at the wrong offset, silently.

### Animation

The signature is the moon. In the hero, the artwork eclipses a flat disc and leaves a crescent; each motion sits on its own node so no two write the same transform:

- `.moon-pass`: entrance, plain CSS (`rz-eclipse`), so it starts at first paint.
- `[data-moon]`: `useScrollFx()` scrubs the disc out as the hero leaves the screen.
- `.moon-blink`: a short eclipse while `html[data-theme-switching]` is set by the theme toggle.

The process section draws its steps as moon phases (`.phase`, `--lit`).

The witch props are flat SVGs in `components/Witchery.tsx`, moved by `app/witch.css` and `hooks/useWitchery.ts` (mounted once in `SiteShell`): Rinn on her broom circling the hero moon over a slowly turning spell circle, candles on the terms list, the cat on the price card, lilac drips under the price list, the order cauldron, roses at the avatar, the footer hat, plus star bursts on order and price buttons, star dust behind a mouse in the hero and bats on the theme toggle. They follow the artist's own Carrd (long pale hair, lilac eyes, crescent, pink roses), so keep the witch looking like her. Rules:

- Transform and opacity only. No library: the orbit is two CSS sine sweeps a quarter lap apart. She stays in front of the moon and the artwork the whole lap (the owner disliked her being cut off behind it).
- Every prop needs `data-spell` on an element with a real box (not `display: contents`). `useWitchery` sets `data-spell-off` off screen, which pauses it, and `data-spell-wait` holds the entrance until it scrolls in. Without JS both are absent and the finished prop shows.
- A new prop must also look right with all animation removed (`prefers-reduced-motion`).

`Intro.tsx` is the opening curtain (`.intro` in `witch.css`): Rinn flies past while the moon fills, then the curtain lifts, about 2.3 s in total. Pure CSS behind `html[data-intro]`, which an inline script sets before first paint once per visit (`sessionStorage['rinnoz-intro']`), and not for hash links, reduced motion or visitors without JS. A click skips it. The hero's own entrance is delayed while the attribute is set. Keep it short: it is fixed time, not real loading.

`useReveal()` handles scroll reveals without GSAP: `[data-anim="up"]` blocks still below the screen get `data-anim-state="wait"` and rise once (CSS transition in `globals.css`). Blocks already on screen, visitors without JS and reduced motion never get a hidden state, and a 6-second fail-safe shows everything.

`ScrollBroom.tsx` (inside the navbar, absolutely positioned so the measured nav height does not change) is the reading-progress line with a small broom on its tip. Reduced motion keeps the line only.

GSAP drives only the hero scrub and the broom, and loads on the first scroll through `src/lib/loadGsap.ts`. Do not import `gsap` statically in a public component. Never add an always-running effect that repaints a large layer: the old starfield did, and phones dropped to about 3 fps.

### i18n

Client-side only, no locale routing. `I18nProvider` resolves locale on mount in priority order `?lang=` → `localStorage['rinnoz-lang']` → `DEFAULT_LOCALE` (`'id'`). Because resolution happens in an effect, SSR HTML is always Indonesian.

Three locales: `id`, `en`, `jp`. **`jp` deliberately covers only `common`, `nav` and `hero`** — everything else falls back to `en` through `t()`'s fallback chain, because pricing and terms copy carries real commitments and unreviewed translations of it would be worse than showing English. The same rule is encoded server-side in `copyLocale()` (`src/lib/orderValidation.ts`), which maps any non-`id` locale to `en` order copy.

`ta<T>(key)` returns **arrays of objects**, not just strings (`gallery.items`, `faq.items`, `terms.blocks`) — the dictionary is a structured content store, not a flat string table.

Copy is written after the artist's own Carrd pages (rinnozuki.carrd.co / rinnoz.carrd.co): Terms of Service, payment methods (Mandiri, DANA, PayPal), revision and refund rules all come from there. Keep the casual first-person voice; avoid generic marketing phrasing. Headings have no small label above them, each fact is stated once where possible (terms are the source, FAQ and process only repeat what a client needs at that moment), no em or en dashes, no "X: Y" labels.

Structured, non-translatable data (prices, URLs, image paths) lives in `src/content/*`; **all prose** lives in `dictionaries.ts`. Gallery captions and pricing tiers are still paired with `src/content/*` **by index**; process steps are not (the timeline renders whatever `process.steps` holds and numbers it itself).

Because `useI18n()` throws outside the provider and nearly every component calls `t()`, anything rendering user-facing copy is necessarily a client component.

### Content

- `src/content/gallery.ts` — 9 artworks, local `/rinnozuki/…` paths. Never point these at the deployed origin.
- `src/content/pricing.ts` — tiers with their example images (square crops of the artist's sheets, `opt/tier-*.webp`; each must show exactly that style and crop; there is no price list picture on the site, so prices change in one place) plus `estimate(style, crop, characters, background)`. That helper is pure and dependency-free **so the order API can re-derive the quote server-side** instead of trusting a number from the browser. Do not build a second rate table. Note the unit: `idrK` is thousands of rupiah (`200` means Rp200,000).
- `src/content/socials.ts` — the default contact links (ten accounts, each with its official logo). The live list is the CMS `socials` section, edited in the admin "Kontak" tab and read by `SocialCards` and `Footer` through `useContent()`. The pre-redesign list carried YouTube/TikTok/Twitch entries pointing at those platforms' own homepages; they were removed rather than fixed.

### Images

`next.config.mjs` sets `images: { unoptimized: true }`, so `next/image` emits **no `srcset`** and passes `src` straight through. To keep phones from pulling 2 MB JPEGs, `src/content/gallery.ts` points at pre-generated WebP variants in `public/rinnozuki/opt/` (`-sm` ≤720px for tiles, `-md` ≤1080px for the lightbox on phones, `-lg` ≤1800px for the lightbox); the original JPEGs stay for the lightbox's "full size" link. The gallery shows art uncropped: `Gallery.tsx` packs rows by each image's ratio (`ratio` saved on admin upload, `bundledRatio()` for the bundled ones) and phones see two rows plus a "see all" button. The hero and the featured tile use a `<picture>` so phones get a smaller file; the hero crop (`heroImageSquare`) only applies while the CMS still uses the bundled hero. Generate new variants offline (e.g. with `sharp` outside the repo) rather than adding `sharp` as a dependency. The `sizes` props throughout the codebase are therefore inert today — correct, and ready for the day the optimizer is enabled, but currently worth zero bytes. Mobile pulls full-size JPEGs (some ~2 MB). Fixing that means enabling the optimizer *and* installing `sharp`, which `vercel.json`'s `installCommand: "npm install --ignore-scripts"` currently blocks. Those two files have to change together or not at all.

## Order pipeline

`OrderModal.tsx` is a single-page form (not the old four-step wizard) that `POST`s JSON to `/api/order`.

Opening it goes through `src/lib/orderBus.ts`, a module-level `CustomEvent`. That indirection exists because `page.tsx` is a Server Component and cannot hold the modal's open state or pass callbacks across that boundary; the bus lets any CTA — navbar, hero, floating button, pricing card, lightbox — reach the single modal instance, and lets the pricing card pass the tier the visitor was looking at as a prefill.

**Never infer success from `res.ok`.** The route answers with an explicit contract:

| HTTP | `status` | meaning |
|---|---|---|
| 200 | `sent` | stored (if configured) and emailed |
| 202 | `stored` | order is in the database, email did **not** go out; `fallback.mailtoUrl` provided |
| 400 | `invalid` | `errors[]` carry `field`, so map them onto inputs directly |
| 413 / 415 | — | payload too large / wrong content type |
| 429 | `rate_limited` | `retryAfterSeconds` + `Retry-After` header |
| 502 | `email_failed` | send failed and nothing was stored |
| 503 | `no_email_provider` | no provider configured and nothing was stored |
| 500 | `error` | unexpected; details are logged, not returned |

`OrderResultMeta` also carries `warnings` — `order_not_persisted` appears when `DATABASE_URL` is unset or the insert fails, which is the honest replacement for the old behaviour where a DB outage lost the order while the user saw success.

The route builds the subject and body **server-side** from the validated payload. An earlier version accepted `subject`, `body` and `mailtoUrl` overrides from the client, which let anyone dictate arbitrary email content into the owner's inbox. Do not reintroduce that.

The text answers are kept in `sessionStorage['rinnoz-order-draft']` until the order is sent, so a reload does not lose them. To test the form states, mock `/api/order` in Playwright (`page.route`).

Attachments: the server still accepts `multipart/form-data` (5 files, 8 MB each, MIME allowlist), but the UI does not send files — references are text links.

`mailto.ts` survives only as an explicit fallback surfaced when a send fails; it is no longer the primary path.

**Testing the endpoint sends a real email** to `ORDER_EMAIL_TO` when SMTP is configured in `.env.local`. Use an invalid payload (400) or the honeypot field to exercise the route without mailing the artist.

## Database

Neon Postgres via `postgres` (postgres.js), one client in `src/lib/db.ts` (`sql()`, `dbConfigured()`, `ensureSchema()`). Everything lives there: CMS content (`cms_content`) and orders (`order_requests`, `order_events`, `email_events`, written by `cms-orders.ts` and `mailer.ts`). Tables are created on first use by `ensureSchema()`; the same DDL is in `db/neon/`. No ORM, no migration runner.

Orders moved off Supabase in Nov 2026: the Supabase project behind the Vercel `SUPABASE_*` env no longer answered (admin showed "TypeError: fetch failed"), and orders placed before the move stayed there. Supabase is gone from the code entirely (client, `/api/auth/reset-password`, `@supabase/*` packages); its old schema is kept for reference in `db/legacy-supabase-20260710.sql`. The `SUPABASE_*` env vars in Vercel are unused.

The public site reads only `cms_content`. Orders are written, then read back only by `/admin` and `/api/orders`. Every page renders identically with the database down. With `DATABASE_URL` unset, orders are not stored (`order_not_persisted` warning) but the email still goes out. **Local dev runs fine with zero env vars**, which also means misconfiguration looks like success.

## Environment variables

All server-side except `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA`.

Admin/CMS: `ADMIN_USERNAME` `ADMIN_PASSWORD_HASH` `ADMIN_SESSION_SECRET` `DATABASE_URL` (Neon) `BLOB_READ_WRITE_TOKEN` (Vercel Blob, preferred) `R2_S3_ENDPOINT` `R2_ACCESS_KEY_ID` `R2_SECRET_ACCESS_KEY` `R2_BUCKET`. See `.env.example`.

`SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `SMTP_SECURE` `SMTP_FROM` `ORDER_EMAIL_TO` `ORDER_EMAIL_FROM` `RESEND_API_KEY` `ADMIN_EMAIL` `CREATOR_NOTIFICATION_EMAIL`

Production values live in Vercel Project Settings → Environment Variables.

## Deploy

Vercel, project `rinnoz`. Functions run in `iad1` (Washington DC, per the Vercel project settings in Nov 2026), so the CMS Neon database is in `aws-us-east-1` next to it.

`vercel.json` pins `installCommand: "npm install --ignore-scripts"`, so **postinstall scripts never run in production**. Do not add dependencies that rely on postinstall (`sharp`, `prisma generate`, Playwright browser downloads) — they will silently no-op.

Vercel's git integration deploys `main` automatically. Vercel refuses commits authored by an account without team access, so commit as the repository owner.

## Admin and CMS

`/admin` (login at `/admin/login`) edits the price list, tier slideshow images, gallery (add/delete/reorder, optional caption, "Unggulan" = 2×2 tile), hero and profile images, and free-form "Section custom" blocks placed between sections. It also lists orders.

- **Auth**: `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` (scrypt, `scripts/hash-admin-password.mjs`, colon-separated so `.env` expansion does not eat it) and `ADMIN_SESSION_SECRET` (≥32 chars). The session is an HMAC-signed cookie `rz_admin` (`src/lib/adminSession.ts`, WebCrypto so it runs in middleware). `src/middleware.ts` gates `/admin*`, `/api/admin/*` and `GET /api/orders`; only `/admin/login`, `/api/admin/login` and `/api/admin/session` are open. The password is never in the repo.
- **Storage**: `src/lib/cms/store.ts` keeps one JSONB row per section in Neon table `cms_content` (auto-created; DDL also in `db/neon/`). Schemas are in `src/lib/cms/types.ts`, defaults and price helpers in `src/lib/cms/content.ts` (zod-free: public components must import values from there, and only *types* from `types.ts`, or visitors download zod); defaults are built from `src/content/*`, so with `DATABASE_URL` unset or Neon down the site renders the bundled content. Reads never throw; writes do. Orders are in the same Neon database (see Database).
- **Images**: cropped in the browser (`src/components/admin/ImageTools.tsx`) into WebP sm ≤720px / lg ≤1800px (JPEG fallback), uploaded to `/api/admin/upload`, stored under a content hash and served by `/media/[key]` with immutable caching. Backend order in `cms/media.ts`: Vercel Blob (`BLOB_READ_WRITE_TOKEN`, public store `rinnoz-media` connected to project `rinnoz`, objects under `media/`; this is what production uses, free on Hobby), then R2 (`R2_*`, unused: R2 is not enabled on the Cloudflare account), then `.data/media/` in local dev. GIFs skip the cropper and are stored once (≤4 MB, Vercel's body limit is ~4.5 MB).
- **Public side**: `page.tsx` is async, calls `getContent()`, and passes it through `ContentProvider`; components read it with `useContent()`. `revalidate = 3600`, and every save calls `revalidatePath('/')`, so changes appear on the next load. `AdminBar` sits inside the navbar's `[data-site-navbar]` (so anchor offsets still measure right) and asks `/api/admin/session` after load, which keeps the page static.
- **Prices**: `estimate()` takes a `RateTable`; the order API re-derives the quote with `ratesFrom(content.pricing)`. Prices inside prose use `{from}`, `{bg}`, `{bgUsd}` tokens filled by `usePriceText()`; never hardcode a price in `dictionaries.ts`. Tier order and crop names are fixed (the order schema depends on them); the content API rejects a reorder.
- **Canvas sections**: a block with `layout: 'canvas'` holds a free-form artboard (`canvasSchema`: aspect, background, up to 40 layers of image/GIF, text or shape). `cms/CanvasView.tsx` renders it for both the public page and the editor; geometry is percent of the artboard and text/radius use `cqw` (`container-type: inline-size`), so it scales like one picture with no JS. Text never drops below 10px on phones. The editor is `admin/CanvasEditor.tsx` (drag, 8 resize handles, rotate knob, snapping, layer list with hide/lock/reorder, undo/redo, phone preview). Colours are validated as `#rrggbb` because they land in inline styles.
- **Placement**: custom sections go into slots tied to the fixed sections, `BLOCK_PLACEMENTS` in `types.ts`: `top` (above the hero), `afterHero`, one `after*` slot per section (`afterGallery`, `afterTerms`, `afterPricing`, `afterProcess`, `afterFaq`, `afterOrder`), `beforeSocials` (the contact section's slot sits before it), and `bottom` (always last). Slots move with their section when the order changes. `page.tsx`'s `SECTIONS` map and the admin's `SECTION_INFO` both list which slot belongs to which section; change them together. The admin "Peta halaman" card shows the page as a list with the blocks in each slot.
- **Site copy**: section `copy` overrides single dictionary keys per language (`id`, `en`; `jp` uses the `en` override). Every key in the `en` dictionary is editable except `gallery.items` and `pricing.tiers` (owned by the Galeri and Price list tabs): `COPY_FIELDS` in `types.ts` walks the dictionary and `copySchema` requires each override to keep the bundled shape (string, list of strings, or list of objects with the same fields). Adding a key to `dictionaries.ts` makes it editable automatically. `ContentProvider` re-provides `I18nContext` with a `t`/`ta` that check `content.copy` first, so components keep calling `t()` as before. Admin tab "Teks situs" groups the fields per section (collapsible, searchable) and shows the bundled text until a field is changed. Background pricing is worded as an estimate to discuss (`pricing.estimator.complexNote` / `complexHint`); `estimate()` still adds the "from" price as the minimum.
- **Contact links**: section `socials` (label, handle, `https://`/`mailto:` link, optional icon from `SOCIAL_ICONS`). Admin tab "Kontak".
- **Announcement**: section `announcement` (enabled, title, body, image, button, `frequency: always | once`). `cms/AnnouncementPopup.tsx` opens it 0.7 s after load; `once` remembers a hash of the text in `localStorage['rinnoz-announcement-seen']`, so editing it shows it again. Admin tab "Pengumuman".
- **Tier slideshow**: `cms/Slideshow.tsx`, used on the pricing card and beside the order form. Advances every 5 s forever while on screen, prev/next/dots/swipe restart the countdown, the pause button and reduced motion stop autoplay. Only the current and the next picture are fetched.

## Remaining unauthenticated surfaces

`GET /api/orders/[publicId]` stays public and restricts its column projection.

Rate limiting on `/api/order` and `/api/admin/login` is per-instance and in-memory; on Vercel each serverless instance keeps its own counter, so it slows a single client rather than enforcing a global limit.

## Conventions

- Components are client-side by default (`"use client"`); only `page.tsx`, `layout.tsx`, `admin/page.tsx` and the route handlers are server code.
- Every module under `src/lib/` that touches env, the database or storage imports `server-only` (`server-env.ts`, `db.ts`, `cms-orders.ts`, `mailer.ts`, `adminAuth.ts`, `cms/store.ts`, `cms/media.ts`, …), which makes leaking them into a client bundle a build error.
- Brand icons are official marks, self-hosted under `public/logos/` and inlined in `BrandIcon.tsx` so they inherit `currentColor` (the contact cards tint them with `text-accent`). Most are simple-icons paths; VGen (SVG glyph) and SociaBuzz (PNG drawn as a CSS mask) come from the brands' own sites, see the header of `BrandIcon.tsx`. `BrandIcon` returns `null` for brands with no official asset (QRIS, DANA, GoPay, Mandiri); callers render a text wordmark. **Do not draw substitutes** — hand-drawn approximations are what this replaced.
- Interactive elements are real `<button>`s with the matching ARIA (`aria-expanded`/`aria-controls` on the FAQ, `role="tablist"` on the pricing tabs, `role="spinbutton"` on the character stepper). The source design used `<span onClick>` throughout; that was not copied.
- Both overlays (`Lightbox` z-50, `OrderModal` z-[70]) trap focus, close on Escape, restore focus to their trigger, and **restore the previous `body.overflow`** rather than blanking it — they can be open in sequence.
- `scripts/*.mjs` scrape X/Twitter into `data/*.json`, but **nothing in `src/` imports those files**; the pre-redesign gallery restated them as a TypeScript literal. After the redesign `src/content/gallery.ts` is a hand-maintained list, so the scrape scripts currently feed nothing.

## QA artifacts

`qa/audit-before/` and `qa/audit-after/` hold Playwright screenshots and measurements across 9 viewport widths × 5 sections, run against production **before the redesign** — they describe the old layout and section names, so treat them as history rather than a current baseline. The harness that produced them is not in the repo and the artifacts cannot be regenerated from it.
