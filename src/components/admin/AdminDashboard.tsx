'use client';

import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { STYLE_KEYS, type StyleKey } from '@/content/pricing';
import {
  BLOCK_PLACEMENTS,
  idrLabel,
  usdLabel,
  type BlockPlacement,
  type CmsAnnouncement,
  type CmsBlock,
  type CmsCopy,
  type CmsSocial,
  type CopyField,
  COPY_FIELDS,
  SECTION_IDS,
  type SectionId,
  SOCIAL_ICONS,
  type CmsImage,
  type ContentSection,
  type SiteContent,
} from '@/lib/cms/types';
import { Slideshow } from '@/components/cms/Slideshow';
import { ASPECTS, ImageField, Thumb, useImagePicker, type AspectOption } from './ImageTools';
import { CanvasEditor, defaultCanvas } from './CanvasEditor';
import { CanvasView } from '@/components/cms/CanvasView';
import { BrandIcon } from '@/components/BrandIcon';
import { dictionaries } from '@/i18n/dictionaries';

/* ------------------------------------------------------------------------ */
/*  Types and small helpers                                                  */
/* ------------------------------------------------------------------------ */

export type OrderRow = { id: string; public_id: string; status: string; client_name: string; package_slug: string | null; created_at: string };
export type Health = Record<string, boolean>;

type Meta = { dbConfigured: boolean; mediaConfigured: boolean; source: 'db' | 'default'; updatedAt?: string };

const TABS = [
  { id: 'harga', label: 'Price list', sections: ['pricing'] },
  { id: 'tier', label: 'Gambar tier', sections: ['pricing'] },
  { id: 'galeri', label: 'Galeri', sections: ['gallery'] },
  { id: 'hero', label: 'Hero & profil', sections: ['hero', 'profile'] },
  { id: 'urutan', label: 'Urutan section', sections: ['layout'] },
  { id: 'section', label: 'Section custom', sections: ['blocks'] },
  { id: 'teks', label: 'Teks situs', sections: ['copy'] },
  { id: 'kontak', label: 'Kontak', sections: ['socials'] },
  { id: 'umum', label: 'Pengumuman', sections: ['announcement'] },
  { id: 'order', label: 'Order', sections: [] },
] as const satisfies readonly { id: string; label: string; sections: readonly ContentSection[] }[];
type TabId = (typeof TABS)[number]['id'];

const PLACEMENT_LABEL: Record<BlockPlacement, string> = {
  top: 'Paling atas (sebelum hero)',
  afterHero: 'Setelah hero',
  afterGallery: 'Setelah galeri',
  afterTerms: 'Setelah ketentuan (sebelum price list)',
  afterPricing: 'Setelah price list',
  afterProcess: 'Setelah alur kerja',
  afterFaq: 'Setelah FAQ',
  afterOrder: 'Setelah form order',
  beforeSocials: 'Sebelum kontak',
  bottom: 'Paling bawah',
};
/** The fixed sections and the custom-block slots around them (see `page.tsx`). */
const SECTION_INFO: Record<SectionId, { label: string; sub: string; before?: BlockPlacement; after?: BlockPlacement }> = {
  gallery: { label: 'Galeri', sub: 'Karya-karya', after: 'afterGallery' },
  terms: { label: 'Ketentuan (ToS)', sub: 'Terms of Service', after: 'afterTerms' },
  pricing: { label: 'Price list', sub: 'Harga dan kalkulator', after: 'afterPricing' },
  process: { label: 'Alur kerja', sub: 'Langkah order', after: 'afterProcess' },
  faq: { label: 'FAQ', sub: 'Tanya jawab', after: 'afterFaq' },
  order: { label: 'Form order', sub: 'Kartu dan tombol form', after: 'afterOrder' },
  socials: { label: 'Kontak', sub: 'Tentang aku dan link akun', before: 'beforeSocials' },
};

/**
 * The page as a list: fixed sections are greyed out, the slots between them
 * show the custom sections placed there and can take a new one.
 */
function PageMap({ blocks, order, onAdd, onPick, readOnly }: { blocks: CmsBlock[]; order: SectionId[]; onAdd?: (p: BlockPlacement) => void; onPick?: (id: string) => void; readOnly?: boolean }) {
  const slot = (placement: BlockPlacement) => {
    const here = blocks.filter((b) => b.placement === placement);
    return (
      <li key={placement} className="flex flex-wrap items-center gap-1.5 rounded-[10px] border border-dashed border-border px-3 py-2">
        {here.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => onPick?.(b.id)}
            disabled={readOnly}
            className={`rounded-full px-3 py-1 text-[12.5px] font-semibold ${b.visible ? 'bg-soft text-accent2' : 'bg-chipbg text-faint line-through'}`}
          >
            {b.title?.trim() || 'Tanpa judul'}
          </button>
        ))}
        {readOnly ? (
          here.length ? null : <span className="px-1 text-[12px] text-faint2">kosong</span>
        ) : (
          <button type="button" onClick={() => onAdd?.(placement)} className="rounded-full px-2.5 py-1 text-[12px] font-semibold text-faint hover:text-ink" aria-label={`Tambah kanvas: ${PLACEMENT_LABEL[placement]}`}>
            + taruh di sini
          </button>
        )}
      </li>
    );
  };
  const fixed = (label: string) => <li className="rounded-[10px] bg-chipbg px-3 py-2 text-[13px] font-semibold text-muted">{label}</li>;
  return (
    <Card
      title="Peta halaman"
      sub={readOnly ? 'Pratinjau urutan, termasuk section custom di antaranya (diatur di tab Section custom).' : 'Urutan situs dari atas ke bawah. Bagian abu-abu itu bagian tetap (urutannya diatur di tab Urutan section); kotak putus-putus itu tempat section custom bisa ditaruh.'}
    >
      <ol className="flex list-none flex-col gap-1.5 p-0">
        {slot('top')}
        {fixed('Hero')}
        {slot('afterHero')}
        {order.map((id) => {
          const info = SECTION_INFO[id];
          return (
            <Fragment key={id}>
              {info.before ? slot(info.before) : null}
              {fixed(info.label)}
              {info.after ? slot(info.after) : null}
            </Fragment>
          );
        })}
        {slot('bottom')}
      </ol>
    </Card>
  );
}

function LayoutTab({ draft, set }: { draft: SiteContent; set: SetFn }) {
  const order = draft.layout.order;
  const moveTo = (i: number, j: number) => set('layout', (prev) => ({ ...prev, order: move(prev.order, i, j) }));
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card title="Urutan section" sub="Atur mana yang di atas, mana yang di bawah. Hero selalu paling atas. Menu navigasi dan daftar halaman di footer ikut urutan ini. Section custom ikut pindah bersama section di atasnya. Jangan lupa Simpan.">
        <ol className="flex list-none flex-col gap-2 p-0">
          <li className="flex items-center gap-3 rounded-[12px] border border-border bg-chipbg px-4 py-3 opacity-80">
            <span className="w-6 text-center font-display text-[18px] font-semibold text-faint">1</span>
            <span>
              <span className="block text-[15px] font-semibold text-ink">Hero</span>
              <span className="block text-[12px] text-faint">Selalu paling atas</span>
            </span>
          </li>
          {order.map((id, i) => (
            <li key={id} className="flex items-center gap-3 rounded-[12px] border border-border bg-inputbg px-4 py-3">
              <span className="w-6 text-center font-display text-[18px] font-semibold text-accent">{i + 2}</span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-ink">{SECTION_INFO[id].label}</span>
                <span className="block text-[12px] text-faint">{SECTION_INFO[id].sub}</span>
              </span>
              <span className="ml-auto flex gap-1.5">
                <button type="button" className={iconBtn} aria-label={`Naikkan ${SECTION_INFO[id].label}`} disabled={i === 0} onClick={() => moveTo(i, i - 1)}>↑</button>
                <button type="button" className={iconBtn} aria-label={`Turunkan ${SECTION_INFO[id].label}`} disabled={i === order.length - 1} onClick={() => moveTo(i, i + 1)}>↓</button>
              </span>
            </li>
          ))}
        </ol>
      </Card>
      <PageMap blocks={draft.blocks} order={order} readOnly />
    </div>
  );
}

const LAYOUTS: { value: CmsBlock['layout']; label: string; aspect: AspectOption }[] = [
  { value: 'image-left', label: 'Gambar kiri, teks kanan', aspect: ASPECTS.landscape },
  { value: 'image-right', label: 'Teks kiri, gambar kanan', aspect: ASPECTS.landscape },
  { value: 'center', label: 'Teks tengah, gambar di bawah', aspect: ASPECTS.wide },
  { value: 'banner', label: 'Banner besar, teks di atas gambar', aspect: ASPECTS.banner },
  { value: 'canvas', label: 'Kanvas bebas (layer ala Photoshop)', aspect: ASPECTS.wide },
];

const GALLERY_ASPECTS = [ASPECTS.original, ASPECTS.square, ASPECTS.portrait, ASPECTS.tall, ASPECTS.landscape, ASPECTS.wide];
const TIER_ASPECTS = [ASPECTS.square, ASPECTS.portrait, ASPECTS.original];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

const inputCls =
  'w-full rounded-[10px] border-[1.5px] border-border bg-inputbg px-3 py-2 text-[14px] text-ink outline-none transition placeholder:text-faint2 focus:border-accent';
const labelCls = 'block text-[12.5px] font-semibold text-muted';
const iconBtn =
  'grid h-8 w-8 place-items-center rounded-full border border-border bg-inputbg text-[13px] text-muted transition hover:border-accent hover:text-ink disabled:opacity-30';

/* ------------------------------------------------------------------------ */
/*  Dashboard                                                                */
/* ------------------------------------------------------------------------ */

export function AdminDashboard({ orders, ordersError, health }: { orders: OrderRow[]; ordersError?: string; health: Health }) {
  const [saved, setSaved] = useState<SiteContent | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('harga');
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/admin/content', { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) {
          window.location.href = '/admin/login';
          return;
        }
        const d = await r.json();
        if (!d.ok) throw new Error(d.error ?? 'Gagal memuat.');
        setSaved(d.content);
        setDraft(d.content);
        setMeta({ dbConfigured: d.dbConfigured, mediaConfigured: d.mediaConfigured, source: d.source, updatedAt: d.updatedAt });
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Gagal memuat.'));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const dirtySections = useMemo(() => {
    if (!saved || !draft) return [] as ContentSection[];
    return (Object.keys(draft) as ContentSection[]).filter((k) => !same(draft[k], saved[k]));
  }, [saved, draft]);

  useEffect(() => {
    if (!dirtySections.length) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirtySections.length]);

  const set = useCallback(<K extends ContentSection>(key: K, value: SiteContent[K] | ((prev: SiteContent[K]) => SiteContent[K])) => {
    setDraft((d) => {
      if (!d) return d;
      const next = typeof value === 'function' ? (value as (p: SiteContent[K]) => SiteContent[K])(d[key]) : value;
      return { ...d, [key]: next };
    });
  }, []);

  const send = async (body: { section: ContentSection; data?: unknown; reset?: boolean }) => {
    const res = await fetch('/api/admin/content', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.ok) throw new Error(d.error ?? `Gagal (${res.status}).`);
    return d as { content: SiteContent; updatedAt?: string };
  };

  const save = async (sections: readonly ContentSection[]) => {
    if (!draft) return;
    const todo = sections.filter((s) => dirtySections.includes(s));
    if (!todo.length) return;
    setSaving(true);
    try {
      let latest: SiteContent | null = null;
      for (const section of todo) latest = (await send({ section, data: draft[section] })).content;
      if (latest) {
        const fresh = latest;
        setSaved(fresh);
        setDraft((d) => (d ? { ...d, ...Object.fromEntries(todo.map((s) => [s, fresh[s]])) } : d));
        setMeta((m) => (m ? { ...m, source: 'db', updatedAt: new Date().toISOString() } : m));
      }
      setToast({ kind: 'ok', text: 'Tersimpan. Situs sudah pakai versi baru (refresh halaman utama untuk melihat).' });
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Gagal menyimpan.' });
    }
    setSaving(false);
  };

  const revert = (sections: readonly ContentSection[]) => {
    if (!saved) return;
    setDraft((d) => (d ? { ...d, ...Object.fromEntries(sections.map((s) => [s, saved[s]])) } : d));
  };

  const resetDefault = async (sections: readonly ContentSection[]) => {
    setSaving(true);
    try {
      let latest: SiteContent | null = null;
      for (const section of sections) latest = (await send({ section, reset: true })).content;
      if (latest) {
        setSaved(latest);
        setDraft(latest);
      }
      setToast({ kind: 'ok', text: 'Dikembalikan ke isi bawaan.' });
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Gagal.' });
    }
    setSaving(false);
  };

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    window.location.href = '/';
  };

  const current = TABS.find((t) => t.id === tab)!;

  return (
    <div className="min-h-[100svh]">
      {/* top bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-navbg backdrop-blur-lg">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <a href="/admin" className="font-display text-[22px] font-semibold text-ink">
            Rinn<span className="text-accent">OZ</span> <span className="text-[15px] italic text-faint">admin</span>
          </a>
          <div className="flex items-center gap-1.5 text-[11.5px]">
            <Pill ok={Boolean(meta?.dbConfigured)} on="Neon tersambung" off="Neon belum diset" />
            <Pill ok={Boolean(meta?.mediaConfigured)} on="Penyimpanan gambar siap" off="Penyimpanan gambar belum diset" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {dirtySections.length ? <span className="text-[12px] font-semibold text-accent2">{dirtySections.length} bagian belum disimpan</span> : null}
            <a href="/" target="_blank" rel="noreferrer" className="btn-quiet !px-4 !py-1.5 text-[13px]">
              Lihat situs ↗
            </a>
            <button type="button" onClick={logout} className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-muted hover:text-ink">
              Logout
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-[1240px] gap-1 overflow-x-auto px-4 pb-2 sm:px-6" aria-label="Bagian admin">
          {TABS.map((t) => {
            const dirty = t.sections.some((s) => dirtySections.includes(s));
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-current={tab === t.id ? 'page' : undefined}
                className={`relative flex-none rounded-full px-4 py-1.5 text-[13.5px] font-semibold transition ${tab === t.id ? 'bg-soft text-accent2' : 'text-muted hover:text-ink'}`}
              >
                {t.label}
                {dirty ? <span aria-label="belum disimpan" className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" /> : null}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
        {meta && !meta.dbConfigured ? (
          <Note>
            Database Neon belum diset (<code>DATABASE_URL</code>), jadi perubahan belum bisa disimpan. Situs tetap jalan dengan isi bawaan.
          </Note>
        ) : null}
        {meta && !meta.mediaConfigured ? (
          <Note>Penyimpanan gambar belum diset. Di komputer lokal gambar disimpan ke folder <code>.data/media</code>; di Vercel upload bakal gagal sampai Vercel Blob (atau R2) disambungkan.</Note>
        ) : null}
        {loadError ? <Note>{loadError}</Note> : null}

        {!draft ? (
          !loadError && tab !== 'order' ? <p className="py-20 text-center text-muted">Memuat isi situs…</p> : null
        ) : (
          <>
            {current.sections.length ? (
              <SaveBar
                dirty={current.sections.some((s) => dirtySections.includes(s))}
                saving={saving}
                onSave={() => save(current.sections)}
                onRevert={() => revert(current.sections)}
                onReset={() => resetDefault(current.sections)}
              />
            ) : null}
            {tab === 'harga' ? <PriceTab draft={draft} saved={saved!} set={set} /> : null}
            {tab === 'tier' ? <TierTab draft={draft} set={set} /> : null}
            {tab === 'galeri' ? <GalleryTab draft={draft} set={set} /> : null}
            {tab === 'hero' ? <HeroTab draft={draft} set={set} /> : null}
            {tab === 'urutan' ? <LayoutTab draft={draft} set={set} /> : null}
            {tab === 'section' ? <BlocksTab draft={draft} set={set} /> : null}
            {tab === 'teks' ? <CopyTab draft={draft} set={set} /> : null}
            {tab === 'kontak' ? <SocialsTab draft={draft} set={set} /> : null}
            {tab === 'umum' ? <AnnouncementTab draft={draft} set={set} /> : null}
          </>
        )}
        {tab === 'order' ? <OrdersTab orders={orders} error={ordersError} health={health} /> : null}
      </main>

      {toast ? (
        <div role="status" className={`fixed bottom-5 left-1/2 z-[95] w-[min(92vw,520px)] -translate-x-1/2 rounded-[14px] border px-4 py-3 text-[13.5px] shadow-shad ${toast.kind === 'ok' ? 'border-accent bg-card text-ink' : 'border-rose-400 bg-card text-ink'}`}>
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}

type SetFn = <K extends ContentSection>(key: K, value: SiteContent[K] | ((prev: SiteContent[K]) => SiteContent[K])) => void;

function Pill({ ok, on, off }: { ok: boolean; on: string; off: string }) {
  return (
    <span className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${ok ? 'border-border text-muted' : 'border-accent text-accent2'}`}>
      <i className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-emerald-400' : 'bg-amber-400'}`} aria-hidden="true" />
      {ok ? on : off}
    </span>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 rounded-[12px] border border-dashed border-border bg-notebg px-4 py-3 text-[13.5px] text-muted">{children}</p>;
}

function SaveBar({ dirty, saving, onSave, onRevert, onReset }: { dirty: boolean; saving: boolean; onSave: () => void; onRevert: () => void; onReset: () => void }) {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <div className="sticky top-[108px] z-30 mb-6 flex flex-wrap items-center gap-2 rounded-[14px] border border-border bg-card px-4 py-2.5 shadow-shad">
      <span className={`text-[13px] font-semibold ${dirty ? 'text-accent2' : 'text-faint'}`}>{dirty ? 'Ada perubahan yang belum disimpan' : 'Semua tersimpan'}</span>
      <span className="ml-auto flex flex-wrap items-center gap-2">
        {confirmReset ? (
          <>
            <span className="text-[12.5px] text-muted">Kembalikan ke isi bawaan?</span>
            <button type="button" onClick={() => { setConfirmReset(false); onReset(); }} className="rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-rose-400 hover:bg-chipbg">
              Ya, reset
            </button>
            <button type="button" onClick={() => setConfirmReset(false)} className="rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-muted hover:bg-chipbg">
              Tidak
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)} className="rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-faint hover:text-ink">
            Reset ke bawaan
          </button>
        )}
        <button type="button" onClick={onRevert} disabled={!dirty || saving} className="btn-quiet !px-4 !py-1.5 text-[13px] disabled:opacity-40">
          Batalkan
        </button>
        <button type="button" onClick={onSave} disabled={!dirty || saving} className="btn-spell !px-5 !py-1.5 text-[13px] disabled:opacity-40">
          {saving ? 'Menyimpan…' : 'Simpan'}
        </button>
      </span>
    </div>
  );
}

function Card({ title, sub, children, className = '' }: { title?: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`grimoire p-5 sm:p-6 ${className}`}>
      {title ? <h2 className="font-display text-[24px] font-semibold leading-tight text-ink">{title}</h2> : null}
      {sub ? <p className="mt-1 text-[13px] text-faint">{sub}</p> : null}
      <div className={title || sub ? 'mt-5' : ''}>{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/*  Price list                                                               */
/* ------------------------------------------------------------------------ */

function useTierNames(style: StyleKey) {
  const { ta } = useI18n();
  return ta<{ name: string; desc: string }>(`pricing.tiers.${style.toLowerCase()}`);
}

function NumberInput({ value, onChange, prefix, suffix, changed, was }: { value: number; onChange: (n: number) => void; prefix?: string; suffix?: string; changed: boolean; was: string }) {
  return (
    <div>
      <div className={`flex items-center rounded-[10px] border-[1.5px] bg-inputbg px-2.5 ${changed ? 'border-accent' : 'border-border'} focus-within:border-accent`}>
        {prefix ? <span className="text-[13px] text-faint">{prefix}</span> : null}
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={100000}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(Math.max(0, Math.min(100000, Math.round(Number(e.target.value) || 0))))}
          className="w-full min-w-0 !rounded-none !border-0 !bg-transparent !px-1.5 !py-2 text-[14px] font-semibold text-ink outline-none"
        />
        {suffix ? <span className="text-[13px] text-faint">{suffix}</span> : null}
      </div>
      {changed ? <p className="mt-0.5 text-[11px] text-faint">sebelumnya {was}</p> : null}
    </div>
  );
}

function PriceTab({ draft, saved, set }: { draft: SiteContent; saved: SiteContent; set: SetFn }) {
  const p = draft.pricing;
  const updateTier = (style: StyleKey, i: number, patch: Partial<SiteContent['pricing']['Chibi'][number]>) =>
    set('pricing', (prev) => ({ ...prev, [style]: prev[style].map((t, j) => (j === i ? { ...t, ...patch } : t)) }));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-6">
        {STYLE_KEYS.map((style) => (
          <PriceStyleCard key={style} style={style} draft={draft} saved={saved} updateTier={updateTier} />
        ))}
        <Card title="Background kompleks" sub="Biaya tambahan sekali per order, tidak dikali jumlah karakter.">
          <div className="grid max-w-[360px] grid-cols-2 gap-3">
            <label className={labelCls}>
              USD
              <div className="mt-1">
                <NumberInput value={p.complexBackground.usd} prefix="$" changed={p.complexBackground.usd !== saved.pricing.complexBackground.usd} was={usdLabel(saved.pricing.complexBackground.usd)} onChange={(usd) => set('pricing', (prev) => ({ ...prev, complexBackground: { ...prev.complexBackground, usd } }))} />
              </div>
            </label>
            <label className={labelCls}>
              IDR (ribu)
              <div className="mt-1">
                <NumberInput value={p.complexBackground.idrK} suffix="k" changed={p.complexBackground.idrK !== saved.pricing.complexBackground.idrK} was={idrLabel(saved.pricing.complexBackground.idrK)} onChange={(idrK) => set('pricing', (prev) => ({ ...prev, complexBackground: { ...prev.complexBackground, idrK } }))} />
              </div>
            </label>
          </div>
        </Card>
      </div>

      <div className="lg:sticky lg:top-[176px] lg:self-start">
        <PricePreview pricing={p} />
      </div>
    </div>
  );
}

function PriceStyleCard({ style, draft, saved, updateTier }: { style: StyleKey; draft: SiteContent; saved: SiteContent; updateTier: (style: StyleKey, i: number, patch: Partial<SiteContent['pricing']['Chibi'][number]>) => void }) {
  const names = useTierNames(style);
  return (
    <Card title={style} sub="Harga per karakter. IDR ditulis dalam ribuan: 25 artinya Rp25.000.">
      <div className="flex flex-col divide-y divide-[var(--divider)]">
        {draft.pricing[style].map((tier, i) => {
          const old = saved.pricing[style][i];
          return (
            <div key={tier.type} className="grid gap-3 py-4 first:pt-0 sm:grid-cols-[140px_110px_110px_1fr] sm:items-start">
              <div>
                <p className="font-display text-[20px] font-semibold leading-tight text-ink">{names[i]?.name ?? tier.type}</p>
                <p className="text-[11.5px] text-faint">{tier.type}</p>
              </div>
              <label className={labelCls}>
                USD
                <div className="mt-1">
                  <NumberInput value={tier.usd} prefix="$" changed={tier.usd !== old.usd} was={usdLabel(old.usd)} onChange={(usd) => updateTier(style, i, { usd })} />
                </div>
              </label>
              <label className={labelCls}>
                IDR (ribu)
                <div className="mt-1">
                  <NumberInput value={tier.idrK} suffix="k" changed={tier.idrK !== old.idrK} was={idrLabel(old.idrK)} onChange={(idrK) => updateTier(style, i, { idrK })} />
                </div>
              </label>
              <label className={labelCls}>
                Keterangan <span className="font-normal text-faint">(opsional)</span>
                <input className={`${inputCls} mt-1`} maxLength={120} value={tier.desc ?? ''} placeholder={names[i]?.desc ?? ''} onChange={(e) => updateTier(style, i, { desc: e.target.value || undefined })} />
              </label>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function PricePreview({ pricing }: { pricing: SiteContent['pricing'] }) {
  const chibi = useTierNames('Chibi');
  const anime = useTierNames('Anime');
  const names = { Chibi: chibi, Anime: anime };
  return (
    <Card title="Pratinjau" sub="Begini price list tampil di situs setelah disimpan.">
      {STYLE_KEYS.map((style) => (
        <div key={style} className="mb-5 last:mb-0">
          <p className="ornament">{style}</p>
          {pricing[style].map((t, i) => (
            <div key={t.type} className="flex items-center justify-between gap-3 border-t border-divider py-2.5 first:border-t-0">
              <span className="min-w-0">
                <span className="block font-display text-[18px] font-semibold leading-tight text-ink">{names[style][i]?.name ?? t.type}</span>
                <span className="block truncate text-[11.5px] text-faint">{t.desc?.trim() || names[style][i]?.desc}</span>
              </span>
              <span className="flex-none text-right">
                <span className="block font-display text-[20px] font-bold leading-none text-accent2">{usdLabel(t.usd)}</span>
                <span className="text-[11px] text-faint">{idrLabel(t.idrK)}</span>
              </span>
            </div>
          ))}
        </div>
      ))}
      <p className="border-t border-divider pt-3 text-[12px] text-muted">
        Background kompleks: +{usdLabel(pricing.complexBackground.usd)} / {idrLabel(pricing.complexBackground.idrK)}
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/*  Tier images                                                              */
/* ------------------------------------------------------------------------ */

function TierTab({ draft, set }: { draft: SiteContent; set: SetFn }) {
  return (
    <div className="flex flex-col gap-6">
      <Note>
        Gambar pertama jadi sampul. Kalau ada lebih dari satu, kartu price list dan form order otomatis jadi slideshow yang ganti tiap 5 detik. Maksimal 12 gambar per tier.
      </Note>
      {STYLE_KEYS.map((style) => (
        <TierStyle key={style} style={style} draft={draft} set={set} />
      ))}
    </div>
  );
}

function TierStyle({ style, draft, set }: { style: StyleKey; draft: SiteContent; set: SetFn }) {
  const names = useTierNames(style);
  const setImages = (i: number, fn: (imgs: CmsImage[]) => CmsImage[]) =>
    set('pricing', (prev) => ({ ...prev, [style]: prev[style].map((t, j) => (j === i ? { ...t, images: fn(t.images) } : t)) }));
  return (
    <Card title={style}>
      <div className="flex flex-col gap-6">
        {draft.pricing[style].map((tier, i) => (
          <div key={tier.type} className="grid gap-4 border-t border-divider pt-5 first:border-t-0 first:pt-0 md:grid-cols-[180px_1fr]">
            <div>
              <p className="font-display text-[20px] font-semibold text-ink">{names[i]?.name ?? tier.type}</p>
              <p className="mb-2 text-[11.5px] text-faint">{tier.images.length} gambar</p>
              <Slideshow images={tier.images} alt="" sizes="180px" className="aspect-square w-full max-w-[180px] rounded-[10px]" />
            </div>
            <ImageStrip images={tier.images} onChange={(fn) => setImages(i, fn)} max={12} aspects={TIER_ASPECTS} />
          </div>
        ))}
      </div>
    </Card>
  );
}

function ImageStrip({ images, onChange, max, aspects }: { images: CmsImage[]; onChange: (fn: (imgs: CmsImage[]) => CmsImage[]) => void; max: number; aspects: AspectOption[] }) {
  const [replacing, setReplacing] = useState<number | null>(null);
  const adder = useImagePicker(aspects, (img) => {
    if (replacing !== null) {
      const at = replacing;
      onChange((list) => list.map((x, j) => (j === at ? img : x)));
      setReplacing(null);
    } else onChange((list) => [...list, img].slice(0, max));
  });
  return (
    <div>
      <ul className="flex list-none flex-wrap gap-3 p-0">
        {images.map((img, i) => (
          <li key={`${img.sm}-${i}`} className="w-[132px]">
            <div className="relative">
              <Thumb image={img} className="aspect-square w-full rounded-[10px] border border-border" />
              {i === 0 ? <span className="absolute left-1.5 top-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] font-bold text-white">Sampul</span> : null}
              {img.gif ? <span className="absolute right-1.5 top-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] font-bold text-white">GIF</span> : null}
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <button type="button" className={iconBtn} aria-label="Geser ke kiri" disabled={i === 0} onClick={() => onChange((l) => move(l, i, i - 1))}>←</button>
              {!img.gif ? (
                <button type="button" className={iconBtn} aria-label="Crop ulang" title="Crop ulang" onClick={() => { setReplacing(i); adder.recrop(img); }}>✂</button>
              ) : null}
              <button type="button" className={iconBtn} aria-label="Geser ke kanan" disabled={i === images.length - 1} onClick={() => onChange((l) => move(l, i, i + 1))}>→</button>
              <button type="button" className={`${iconBtn} hover:!border-rose-400 hover:!text-rose-400`} aria-label="Hapus" title="Hapus" disabled={images.length <= 1} onClick={() => onChange((l) => l.filter((_, j) => j !== i))}>✕</button>
            </div>
          </li>
        ))}
        {images.length < max ? (
          <li>
            <button type="button" onClick={() => { setReplacing(null); adder.pick(); }} className="grid aspect-square w-[132px] place-items-center rounded-[10px] border-[1.5px] border-dashed border-border text-[13px] font-semibold text-muted transition hover:border-accent hover:text-accent2">
              + Tambah
            </button>
          </li>
        ) : null}
      </ul>
      {adder.elements}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  Gallery                                                                  */
/* ------------------------------------------------------------------------ */

function GalleryTab({ draft, set }: { draft: SiteContent; set: SetFn }) {
  const items = draft.gallery;
  const update = (i: number, patch: Partial<SiteContent['gallery'][number]>) => set('gallery', (prev) => prev.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  const adder = useImagePicker(GALLERY_ASPECTS, (image) =>
    set('gallery', (prev) => [{ id: newId('art'), image, title: 'Karya baru', featured: false }, ...prev]),
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={adder.pick} className="btn-spell text-[14px]" disabled={items.length >= 60}>
          + Tambah gambar
        </button>
        <p className="text-[13px] text-faint">
          {items.length} karya. Yang ditandai <b className="text-accent2">Unggulan</b> tampil besar (2×2) di galeri. Urutan di sini sama dengan urutan di situs.
        </p>
      </div>
      {adder.elements}

      <ul className="grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item, i) => (
          <li key={item.id} className={`grimoire flex flex-col gap-3 p-4 ${item.featured ? 'ring-1 ring-[var(--accent)]' : ''}`}>
            <ImageField image={item.image} aspects={GALLERY_ASPECTS} thumbClass="h-36 w-28" onChange={(image) => image && update(i, { image })} />
            <label className={labelCls}>
              Judul
              <input className={`${inputCls} mt-1`} maxLength={80} value={item.title} onChange={(e) => update(i, { title: e.target.value })} />
            </label>
            <label className={labelCls}>
              Deskripsi <span className="font-normal text-faint">(opsional)</span>
              <textarea className={`${inputCls} mt-1 min-h-[64px] resize-y`} maxLength={200} value={item.desc ?? ''} placeholder={item.copyIndex !== undefined ? 'Kosong = pakai keterangan bawaan' : 'Misalnya: Commission, chibi full body'} onChange={(e) => update(i, { desc: e.target.value || undefined })} />
            </label>
            <div className="mt-auto flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-muted">
                <input type="checkbox" checked={item.featured} onChange={(e) => update(i, { featured: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
                Unggulan
              </label>
              <span className="ml-auto flex gap-1.5">
                <button type="button" className={iconBtn} aria-label="Naikkan" disabled={i === 0} onClick={() => set('gallery', (l) => move(l, i, i - 1))}>↑</button>
                <button type="button" className={iconBtn} aria-label="Turunkan" disabled={i === items.length - 1} onClick={() => set('gallery', (l) => move(l, i, i + 1))}>↓</button>
                <button type="button" className={`${iconBtn} hover:!border-rose-400 hover:!text-rose-400`} aria-label="Hapus" onClick={() => set('gallery', (l) => l.filter((_, j) => j !== i))}>✕</button>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  Hero & profile                                                           */
/* ------------------------------------------------------------------------ */

function HeroTab({ draft, set }: { draft: SiteContent; set: SetFn }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card title="Gambar pinned (hero)" sub="Gambar besar di bagian paling atas. Potongan 4:5 paling pas.">
        <ImageField image={draft.hero.image} aspects={[ASPECTS.portrait, ASPECTS.original]} thumbClass="h-56 w-44" onChange={(image) => image && set('hero', { image })} hint="GIF juga bisa, maksimal 4 MB." />
      </Card>
      <Card title="Foto profil" sub="Dipakai di kartu kontak dan label kecil di bawah gambar hero.">
        <ImageField image={draft.profile.image} aspects={[ASPECTS.square]} thumbClass="h-36 w-36 !rounded-full" onChange={(image) => image && set('profile', { image })} />
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  Site copy                                                                */
/* ------------------------------------------------------------------------ */

type CopyLang = 'id' | 'en';
type Item = Record<string, string>;

/** Groups in page order; keys are the dictionary's top-level sections. */
const COPY_GROUPS: { prefix: string; title: string; sub?: string }[] = [
  { prefix: 'hero', title: 'Hero (paling atas)' },
  { prefix: 'gallery', title: 'Galeri', sub: 'Judul dan keterangan tiap karya diatur di tab Galeri.' },
  { prefix: 'terms', title: 'Ketentuan (ToS)' },
  { prefix: 'pricing', title: 'Price list', sub: 'Harga dan nama tier diatur di tab Price list.' },
  { prefix: 'process', title: 'Alur kerja' },
  { prefix: 'faq', title: 'FAQ' },
  { prefix: 'order.modal', title: 'Form order (pop-up)' },
  { prefix: 'order.errors', title: 'Pesan error di form order' },
  { prefix: 'order', title: 'Form order (bagian di halaman)' },
  { prefix: 'socials', title: 'Kontak / Tentang aku' },
  { prefix: 'footer', title: 'Footer' },
  { prefix: 'nav', title: 'Menu navigasi', sub: 'Nama menu juga dipakai di footer.' },
  { prefix: 'common', title: 'Tulisan kecil umum' },
];
const groupOf = (key: string) => COPY_GROUPS.find((g) => key === g.prefix || key.startsWith(`${g.prefix}.`))!.prefix;

const COPY_LABEL: Record<string, string> = {
  'hero.status': 'Status komisi', 'hero.kicker': 'Tulisan kecil di atas judul', 'hero.h1a': 'Judul baris 1', 'hero.h1b': 'Judul baris 2',
  'hero.lede': 'Teks pembuka', 'hero.facts': 'Baris info di bawah tombol', 'hero.btnOrder': 'Tombol order', 'hero.btnPrice': 'Tombol price list',
  'hero.avatarTag': 'Label di bawah gambar', 'hero.imageAlt': 'Deskripsi gambar (untuk pembaca layar)',
  'gallery.lightbox.orderThis': 'Tombol order di tampilan gambar besar', 'gallery.lightbox.close': 'Tombol tutup', 'gallery.lightbox.counter': 'Penomoran gambar', 'gallery.lightbox.full': 'Link ukuran asli',
  'terms.rules': 'Poin-poin ketentuan', 'terms.agree': 'Kalimat persetujuan di bawah',
  'pricing.tabs.chibi': 'Tab Chibi', 'pricing.tabs.anime': 'Tab Anime', 'pricing.hint': 'Petunjuk klik tier', 'pricing.notes': 'Catatan di bawah price list',
  'pricing.estimator.perChar': 'Satuan "karakter"', 'pricing.estimator.chars': 'Label jumlah karakter', 'pricing.estimator.background': 'Label background',
  'pricing.estimator.simple': 'Pilihan background sederhana', 'pricing.estimator.complex': 'Pilihan background kompleks',
  'pricing.estimator.complexNote': 'Tulisan kecil di bawah pilihan background', 'pricing.estimator.complexHint': 'Catatan saat pilih background Kompleks',
  'pricing.estimator.base': 'Label perkiraan harga', 'pricing.estimator.orderThis': 'Tombol pesan tier', 'pricing.sheetLink': 'Link gambar price list',
  'process.steps': 'Langkah-langkah', 'process.note': 'Catatan di bawah alur',
  'faq.items': 'Pertanyaan dan jawaban',
  'order.cardTitle': 'Judul kartu "yang perlu disiapin"', 'order.fields': 'Daftar yang perlu disiapin', 'order.cardBody': 'Teks di kartu', 'order.openForm': 'Tombol buka form',
  'socials.avatarAlt': 'Deskripsi foto profil', 'socials.ctaOrder': 'Tombol order', 'socials.ctaDm': 'Tombol DM',
  'footer.tagline': 'Kalimat di footer', 'footer.navTitle': 'Judul daftar halaman', 'footer.findTitle': 'Judul daftar akun', 'footer.emailLabel': 'Label email', 'footer.rights': 'Tulisan hak cipta', 'footer.backToTop': 'Tombol ke atas',
  'nav.top': 'Beranda', 'nav.gallery': 'Galeri', 'nav.pricing': 'Harga', 'nav.process': 'Proses', 'nav.faq': 'FAQ', 'nav.order': 'Order', 'nav.terms': 'Ketentuan', 'nav.socials': 'Kontak',
  'nav.cta': 'Tombol pesan (layar lebar)', 'nav.ctaShort': 'Tombol pesan (HP)', 'nav.menu': 'Tombol menu', 'nav.themeToLight': 'Ganti ke mode terang', 'nav.themeToNight': 'Ganti ke mode malam', 'nav.language': 'Bahasa',
};
const LAST_LABEL: Record<string, string> = { eyebrow: 'Tulisan kecil di atas judul', title: 'Judul', intro: 'Teks pengantar' };
const ITEM_LABEL: Record<string, string> = { q: 'Pertanyaan', a: 'Jawaban', title: 'Judul', body: 'Isi' };
const TOKEN_HINT: Record<string, string> = {
  from: '{from} = harga termurah dari price list',
  bg: '{bg} = patokan background kompleks (USD / IDR)',
  bgUsd: '{bgUsd} = patokan background dalam USD',
  email: '{email} = email order',
  current: '{current} = nomor gambar',
  total: '{total} = jumlah gambar',
  id: '{id} = nomor referensi order',
};

function copyLabel(key: string) {
  if (COPY_LABEL[key]) return COPY_LABEL[key];
  const last = key.split('.').pop()!;
  return LAST_LABEL[last] ?? last.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}
function tokensIn(v: unknown): string[] {
  const found = new Set<string>();
  JSON.stringify(v ?? '').replace(/\{(\w+)\}/g, (_, k: string) => (found.add(k), ''));
  return [...found].filter((k) => TOKEN_HINT[k]);
}

function dictDefault(lang: CopyLang, key: string): unknown {
  return key.split('.').reduce<unknown>((acc, part) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[part] : undefined), dictionaries[lang]);
}

function CopyTab({ draft, set }: { draft: SiteContent; set: SetFn }) {
  const [lang, setLang] = useState<CopyLang>('id');
  const [query, setQuery] = useState('');
  const copy = draft.copy;
  const value = <T,>(key: string): T => ((copy[key] as Record<CopyLang, unknown> | undefined)?.[lang] ?? dictDefault(lang, key)) as T;
  const custom = (key: string) => (copy[key] as Record<CopyLang, unknown> | undefined)?.[lang] !== undefined;
  const put = (key: string, v: unknown) =>
    set('copy', (prev) => ({ ...prev, [key]: { ...(prev[key] as object | undefined), [lang]: v } }) as CmsCopy);
  const reset = (key: string) =>
    set('copy', (prev) => {
      const entry = { ...(prev[key] as Record<string, unknown> | undefined) };
      delete entry[lang];
      const next = { ...prev, [key]: entry } as Record<string, unknown>;
      if (!Object.keys(entry).length) delete next[key];
      return next as CmsCopy;
    });

  const q = query.trim().toLowerCase();
  const matches = (f: CopyField) => !q || copyLabel(f.key).toLowerCase().includes(q) || JSON.stringify(value(f.key) ?? '').toLowerCase().includes(q);
  const changedIn = (prefix: string) => COPY_FIELDS.filter((f) => groupOf(f.key) === prefix && custom(f.key)).length;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className="text-[13px] font-semibold text-muted">Bahasa:</span>
        {(['id', 'en'] as const).map((l) => (
          <button key={l} type="button" onClick={() => setLang(l)} className={`rounded-full px-4 py-1.5 text-[13px] font-semibold ${lang === l ? 'bg-soft text-accent2' : 'text-muted hover:text-ink'}`}>
            {l === 'id' ? 'Indonesia' : 'English (juga dipakai versi JP)'}
          </button>
        ))}
        <input type="search" className={`${inputCls} ml-auto !w-auto min-w-[220px] flex-1 sm:flex-none`} placeholder="Cari teks…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Cari teks" />
        <p className="basis-full text-[13px] text-faint">Semua tulisan di situs, per bahasa, dikelompokkan per bagian. Kolom yang belum kamu ubah pakai teks bawaan. Jangan lupa Simpan.</p>
      </div>
      <div className="flex flex-col gap-3">
        {COPY_GROUPS.map((g) => {
          const fields = COPY_FIELDS.filter((f) => groupOf(f.key) === g.prefix && matches(f));
          if (!fields.length) return null;
          const changed = changedIn(g.prefix);
          return (
            <details key={g.prefix} open={Boolean(q)} className="grimoire group p-0">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4">
                <span className="font-display text-[21px] font-semibold text-ink">{g.title}</span>
                {changed ? <span className="rounded-full bg-soft px-2.5 py-0.5 text-[11.5px] font-bold text-accent2">{changed} diubah</span> : null}
                <span aria-hidden="true" className="ml-auto text-faint transition group-open:rotate-180">▾</span>
              </summary>
              <div className="flex flex-col gap-5 border-t border-border px-5 pb-5 pt-4">
                {g.sub ? <p className="text-[12.5px] text-faint">{g.sub}</p> : null}
                {fields.map((f) => {
                  const v = value<unknown>(f.key);
                  const tokens = tokensIn(dictDefault(lang, f.key));
                  return (
                    <div key={f.key}>
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className={labelCls}>{copyLabel(f.key)}</span>
                        {custom(f.key) ? (
                          <button type="button" onClick={() => reset(f.key)} className="ml-auto text-[12px] font-semibold text-faint hover:text-rose-400">
                            Balikin ke bawaan
                          </button>
                        ) : (
                          <span className="ml-auto text-[11.5px] text-faint">bawaan</span>
                        )}
                      </div>
                      {tokens.length ? <p className="mb-2 text-[12px] text-faint">{tokens.map((k) => TOKEN_HINT[k]).join(' · ')}. Biarkan tulisan dalam kurung kurawal apa adanya.</p> : null}
                      {f.kind === 'text' ? (
                        (v as string)?.length > 70 ? (
                          <textarea className={`${inputCls} min-h-[70px] resize-y`} maxLength={1500} value={(v as string) ?? ''} onChange={(e) => put(f.key, e.target.value)} />
                        ) : (
                          <input className={inputCls} maxLength={1500} value={(v as string) ?? ''} onChange={(e) => put(f.key, e.target.value)} />
                        )
                      ) : f.kind === 'list' ? (
                        <ListEditor items={(v as string[]) ?? []} onChange={(items) => put(f.key, items)} />
                      ) : (
                        <ItemsEditor fields={f.fields} items={(v as Item[]) ?? []} onChange={(items) => put(f.key, items)} />
                      )}
                    </div>
                  );
                })}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}

function ListEditor({ items, onChange }: { items: string[]; onChange: (items: string[]) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-1.5">
          <textarea className={`${inputCls} min-h-[44px] flex-1 resize-y`} maxLength={600} rows={1} value={item} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" className={iconBtn} aria-label="Naikkan" disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))}>↑</button>
          <button type="button" className={iconBtn} aria-label="Turunkan" disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))}>↓</button>
          <button type="button" className={`${iconBtn} hover:!border-rose-400 hover:!text-rose-400`} aria-label="Hapus" onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, ''])} disabled={items.length >= 30} className="self-start text-[13px] font-semibold text-accent2 hover:text-ink">
        + Tambah baris
      </button>
    </div>
  );
}

function ItemsEditor({ fields, items, onChange }: { fields: string[]; items: Item[]; onChange: (items: Item[]) => void }) {
  const edit = (i: number, k: string, v: string) => onChange(items.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const blank = () => Object.fromEntries(fields.map((k) => [k, ''])) as Item;
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => (
        <div key={i} className="rounded-[12px] border border-border p-3">
          <div className="mb-2 flex items-center gap-1.5">
            <span className="text-[12px] font-bold text-accent">#{i + 1}</span>
            <span className="ml-auto flex gap-1.5">
              <button type="button" className={iconBtn} aria-label="Naikkan" disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))}>↑</button>
              <button type="button" className={iconBtn} aria-label="Turunkan" disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))}>↓</button>
              <button type="button" className={`${iconBtn} hover:!border-rose-400 hover:!text-rose-400`} aria-label="Hapus" onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button>
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {fields.map((k, fi) =>
              fi === 0 ? (
                <input key={k} className={inputCls} maxLength={1500} placeholder={ITEM_LABEL[k] ?? k} aria-label={ITEM_LABEL[k] ?? k} value={item[k] ?? ''} onChange={(e) => edit(i, k, e.target.value)} />
              ) : (
                <textarea key={k} className={`${inputCls} min-h-[60px] resize-y`} maxLength={1500} placeholder={ITEM_LABEL[k] ?? k} aria-label={ITEM_LABEL[k] ?? k} value={item[k] ?? ''} onChange={(e) => edit(i, k, e.target.value)} />
              ),
            )}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, blank()])} disabled={items.length >= 30} className="self-start text-[13px] font-semibold text-accent2 hover:text-ink">
        + Tambah
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  Contact links                                                            */
/* ------------------------------------------------------------------------ */

const ICON_LABEL: Record<(typeof SOCIAL_ICONS)[number], string> = {
  instagram: 'Instagram', x: 'X / Twitter', discord: 'Discord', vgen: 'VGen', fiverr: 'Fiverr', sociabuzz: 'SociaBuzz',
  youtube: 'YouTube', tiktok: 'TikTok', twitch: 'Twitch', carrd: 'Carrd', paypal: 'PayPal',
};

function SocialsTab({ draft, set }: { draft: SiteContent; set: SetFn }) {
  const list = draft.socials;
  const update = (i: number, patch: Partial<CmsSocial>) => set('socials', (prev) => prev.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const add = () => set('socials', (prev) => [...prev, { id: newId('link'), label: 'Platform baru', handle: '', href: 'https://' }]);
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={add} className="btn-spell text-[14px]" disabled={list.length >= 24}>+ Tambah link</button>
        <p className="basis-full text-[13px] text-faint">Kartu di bagian Kontak dan ikon di footer. Hapus, tambah, ganti link, atau atur urutannya, lalu Simpan.</p>
      </div>
      {!list.length ? <Note>Belum ada link kontak.</Note> : null}
      <ul className="grid list-none gap-3 p-0 md:grid-cols-2">
        {list.map((x, i) => (
          <li key={x.id} className="grimoire p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-border bg-chipbg text-accent">
                {x.icon ? <BrandIcon name={x.icon} size={x.icon === 'fiverr' ? 24 : 17} /> : <span className="font-display text-[16px] font-semibold">{x.label.charAt(0)}</span>}
              </span>
              <span className="font-display text-[18px] font-semibold text-ink">{x.label || 'Tanpa nama'}</span>
              <span className="ml-auto flex gap-1.5">
                <button type="button" className={iconBtn} aria-label="Naikkan" disabled={i === 0} onClick={() => set('socials', (l) => move(l, i, i - 1))}>↑</button>
                <button type="button" className={iconBtn} aria-label="Turunkan" disabled={i === list.length - 1} onClick={() => set('socials', (l) => move(l, i, i + 1))}>↓</button>
                <button type="button" className={`${iconBtn} hover:!border-rose-400 hover:!text-rose-400`} aria-label="Hapus" onClick={() => set('socials', (l) => l.filter((_, j) => j !== i))}>✕</button>
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className={labelCls}>
                Nama platform
                <input className={`${inputCls} mt-1`} maxLength={40} value={x.label} onChange={(e) => update(i, { label: e.target.value })} />
              </label>
              <label className={labelCls}>
                Username / keterangan
                <input className={`${inputCls} mt-1`} maxLength={80} value={x.handle} onChange={(e) => update(i, { handle: e.target.value })} />
              </label>
              <label className={`${labelCls} sm:col-span-2`}>
                Link
                <input className={`${inputCls} mt-1`} maxLength={300} placeholder="https://…" value={x.href} onChange={(e) => update(i, { href: e.target.value })} />
              </label>
              <label className={`${labelCls} sm:col-span-2`}>
                Logo
                <select className={`${inputCls} mt-1`} value={x.icon ?? ''} onChange={(e) => update(i, { icon: (e.target.value || undefined) as CmsSocial['icon'] })}>
                  <option value="">Tanpa logo (huruf depan)</option>
                  {SOCIAL_ICONS.map((ic) => (
                    <option key={ic} value={ic}>{ICON_LABEL[ic]}</option>
                  ))}
                </select>
              </label>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  Announcement                                                             */
/* ------------------------------------------------------------------------ */

function AnnouncementTab({ draft, set }: { draft: SiteContent; set: SetFn }) {
  const a = draft.announcement;
  const patch = (p: Partial<CmsAnnouncement>) => set('announcement', (prev) => ({ ...prev, ...p }));
  const empty = !a.title?.trim() && !a.body?.trim() && !a.image;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <Card title="Pengumuman" sub="Pop-up yang muncul waktu orang buka situs. Nyalakan, tulis isinya, lalu Simpan.">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-2 text-[14px] font-semibold text-ink sm:col-span-2">
            <input type="checkbox" checked={a.enabled} onChange={(e) => patch({ enabled: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
            Pengumuman aktif
          </label>
          {a.enabled && empty ? <p className="text-[12.5px] font-semibold text-amber-400 sm:col-span-2">Isi judul, teks atau gambar dulu, pengumuman kosong tidak ditampilkan.</p> : null}
          <label className={`${labelCls} sm:col-span-2`}>
            Judul
            <input className={`${inputCls} mt-1`} maxLength={120} value={a.title ?? ''} onChange={(e) => patch({ title: e.target.value })} />
          </label>
          <label className={`${labelCls} sm:col-span-2`}>
            Isi <span className="font-normal text-faint">(baris kosong = paragraf baru)</span>
            <textarea className={`${inputCls} mt-1 min-h-[120px] resize-y`} maxLength={1500} value={a.body ?? ''} onChange={(e) => patch({ body: e.target.value })} />
          </label>
          <label className={labelCls}>
            Tulisan tombol <span className="font-normal text-faint">(opsional)</span>
            <input className={`${inputCls} mt-1`} maxLength={40} value={a.buttonLabel ?? ''} onChange={(e) => patch({ buttonLabel: e.target.value || undefined })} />
          </label>
          <label className={labelCls}>
            Link tombol
            <input className={`${inputCls} mt-1`} maxLength={300} placeholder="https://… atau #order" value={a.buttonHref ?? ''} onChange={(e) => patch({ buttonHref: e.target.value || undefined })} />
          </label>
          <label className={`${labelCls} sm:col-span-2`}>
            Muncul
            <select className={`${inputCls} mt-1`} value={a.frequency} onChange={(e) => patch({ frequency: e.target.value as CmsAnnouncement['frequency'] })}>
              <option value="always">Setiap kali situs dibuka</option>
              <option value="once">Sekali per pengunjung (muncul lagi kalau isinya diganti)</option>
            </select>
          </label>
          <div className="sm:col-span-2">
            <p className={`${labelCls} mb-2`}>Gambar atau GIF <span className="font-normal text-faint">(opsional)</span></p>
            <ImageField image={a.image} aspects={[ASPECTS.landscape, ASPECTS.square, ASPECTS.original]} thumbClass="h-32 w-44" onChange={(image) => patch({ image })} />
            {a.image ? (
              <button type="button" onClick={() => patch({ image: undefined })} className="mt-2 text-[12.5px] font-semibold text-faint hover:text-rose-400">
                Hapus gambar
              </button>
            ) : null}
          </div>
        </div>
      </Card>
      <Card title="Pratinjau" sub={a.enabled ? 'Begini kira-kira tampilannya.' : 'Lagi mati, tidak muncul di situs.'}>
        <div className={`grimoire p-5 ${a.enabled ? '' : 'opacity-60'}`}>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">✦ Pengumuman</p>
          {a.image ? <Thumb image={a.image} className="mt-3 h-32 w-full" /> : null}
          {a.title?.trim() ? <p className="mt-2 font-display text-[22px] font-semibold leading-tight text-ink">{a.title}</p> : null}
          {a.body?.trim() ? <p className="mt-2 whitespace-pre-line text-[13.5px] text-muted">{a.body}</p> : null}
          {a.buttonLabel?.trim() ? <span className="btn-spell mt-4 inline-flex text-[13px]">{a.buttonLabel}</span> : null}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  Custom sections                                                          */
/* ------------------------------------------------------------------------ */

function BlocksTab({ draft, set }: { draft: SiteContent; set: SetFn }) {
  const blocks = draft.blocks;
  const update = (i: number, patch: Partial<CmsBlock>) => set('blocks', (prev) => prev.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const [editing, setEditing] = useState<string | null>(null);
  const add = (canvas: boolean, placement: BlockPlacement = 'afterGallery') => {
    const id = newId('box');
    set('blocks', (prev) => [
      ...prev,
      canvas
        ? { id, visible: true, placement, layout: 'canvas', title: 'Kanvas baru', canvas: defaultCanvas() }
        : { id, visible: true, placement, layout: 'image-left', title: 'Judul baru', body: '' },
    ]);
    if (canvas) setEditing(id);
  };
  const pick = (id: string) => {
    document.getElementById(`block-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const editingIndex = blocks.findIndex((b) => b.id === editing);
  const editingBlock = editingIndex >= 0 ? blocks[editingIndex] : null;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => add(false)} className="btn-spell text-[14px]" disabled={blocks.length >= 30}>
          + Section teks/gambar
        </button>
        <button type="button" onClick={() => add(true)} className="btn-quiet text-[14px]" disabled={blocks.length >= 30}>
          + Kanvas bebas
        </button>
        <p className="basis-full text-[13px] text-faint">Kotak di antara bagian situs. Section teks/gambar cepat diisi; kanvas bebas bisa disusun layer per layer (teks, gambar, GIF, bentuk). Semua bisa disembunyikan tanpa dihapus. Jangan lupa klik Simpan biar muncul di situs.</p>
      </div>
      <div className="mb-6">
        <PageMap blocks={blocks} order={draft.layout.order} onAdd={(p) => add(true, p)} onPick={pick} />
      </div>
      {editingBlock?.canvas ? (
        <CanvasEditor
          title={editingBlock.title ?? 'Kanvas'}
          value={editingBlock.canvas}
          onChange={(canvas) => update(editingIndex, { canvas })}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {!blocks.length ? <Note>Belum ada section custom.</Note> : null}
      <ul className="flex list-none flex-col gap-4 p-0">
        {blocks.map((block, i) => {
          const layout = LAYOUTS.find((l) => l.value === block.layout) ?? LAYOUTS[0];
          return (
            <li key={block.id} id={`block-${block.id}`} className={`grimoire scroll-mt-48 p-5 ${block.visible ? '' : 'opacity-70'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-[20px] font-semibold text-ink">{block.title?.trim() || 'Tanpa judul'}</span>
                {!block.visible ? <span className="rounded-full bg-chipbg px-2 py-0.5 text-[11px] font-bold text-muted">Disembunyikan</span> : null}
                <span className="ml-auto flex gap-1.5">
                  <button type="button" className={iconBtn} aria-label="Naikkan" disabled={i === 0} onClick={() => set('blocks', (l) => move(l, i, i - 1))}>↑</button>
                  <button type="button" className={iconBtn} aria-label="Turunkan" disabled={i === blocks.length - 1} onClick={() => set('blocks', (l) => move(l, i, i + 1))}>↓</button>
                  <button type="button" className={`${iconBtn} hover:!border-rose-400 hover:!text-rose-400`} aria-label="Hapus" onClick={() => set('blocks', (l) => l.filter((_, j) => j !== i))}>✕</button>
                </span>
              </div>

              {block.layout === 'canvas' ? (
                <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_300px]">
                  <div>
                    {block.canvas ? (
                      <button type="button" onClick={() => setEditing(block.id)} className="block w-full overflow-hidden rounded-[12px] border border-border text-left transition hover:border-accent" aria-label="Buka editor kanvas">
                        <CanvasView canvas={block.canvas} />
                      </button>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-3">
                    <button type="button" onClick={() => { if (!block.canvas) update(i, { canvas: defaultCanvas() }); setEditing(block.id); }} className="btn-spell text-[14px]">
                      Buka editor kanvas
                    </button>
                    <p className="text-[12px] text-faint">{block.canvas?.layers.length ?? 0} layer. Kanvas kosong tidak ditampilkan di situs.</p>
                    <label className={labelCls}>
                      Nama (untuk pembaca layar)
                      <input className={`${inputCls} mt-1`} maxLength={120} value={block.title ?? ''} onChange={(e) => update(i, { title: e.target.value || undefined })} />
                    </label>
                    <label className={labelCls}>
                      Posisi
                      <select className={`${inputCls} mt-1`} value={block.placement} onChange={(e) => update(i, { placement: e.target.value as BlockPlacement })}>
                        {BLOCK_PLACEMENTS.map((p) => (
                          <option key={p} value={p}>{PLACEMENT_LABEL[p]}</option>
                        ))}
                      </select>
                    </label>
                    <label className={labelCls}>
                      Tata letak
                      <select className={`${inputCls} mt-1`} value={block.layout} onChange={(e) => update(i, { layout: e.target.value as CmsBlock['layout'] })}>
                        {LAYOUTS.map((l) => (
                          <option key={l.value} value={l.value}>{l.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-muted">
                      <input type="checkbox" checked={block.visible} onChange={(e) => update(i, { visible: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
                      Tampilkan di situs
                    </label>
                  </div>
                </div>
              ) : (
              <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_300px]">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={labelCls}>
                    Posisi
                    <select className={`${inputCls} mt-1`} value={block.placement} onChange={(e) => update(i, { placement: e.target.value as BlockPlacement })}>
                      {BLOCK_PLACEMENTS.map((p) => (
                        <option key={p} value={p}>{PLACEMENT_LABEL[p]}</option>
                      ))}
                    </select>
                  </label>
                  <label className={labelCls}>
                    Tata letak
                    <select className={`${inputCls} mt-1`} value={block.layout} onChange={(e) => {
                      const next = e.target.value as CmsBlock['layout'];
                      update(i, next === 'canvas' && !block.canvas ? { layout: next, canvas: defaultCanvas() } : { layout: next });
                    }}>
                      {LAYOUTS.map((l) => (
                        <option key={l.value} value={l.value}>{l.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className={labelCls}>
                    Label kecil <span className="font-normal text-faint">(opsional)</span>
                    <input className={`${inputCls} mt-1`} maxLength={60} value={block.eyebrow ?? ''} onChange={(e) => update(i, { eyebrow: e.target.value || undefined })} />
                  </label>
                  <label className={labelCls}>
                    Judul
                    <input className={`${inputCls} mt-1`} maxLength={120} value={block.title ?? ''} onChange={(e) => update(i, { title: e.target.value || undefined })} />
                  </label>
                  <label className={`${labelCls} sm:col-span-2`}>
                    Isi teks <span className="font-normal text-faint">(baris kosong = paragraf baru)</span>
                    <textarea className={`${inputCls} mt-1 min-h-[110px] resize-y`} maxLength={2000} value={block.body ?? ''} onChange={(e) => update(i, { body: e.target.value || undefined })} />
                  </label>
                  <label className={labelCls}>
                    Tulisan tombol <span className="font-normal text-faint">(opsional)</span>
                    <input className={`${inputCls} mt-1`} maxLength={40} value={block.buttonLabel ?? ''} onChange={(e) => update(i, { buttonLabel: e.target.value || undefined })} />
                  </label>
                  <label className={labelCls}>
                    Link tombol
                    <input className={`${inputCls} mt-1`} maxLength={300} placeholder="https://… atau #pricing" value={block.buttonHref ?? ''} onChange={(e) => update(i, { buttonHref: e.target.value || undefined })} />
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-muted sm:col-span-2">
                    <input type="checkbox" checked={block.visible} onChange={(e) => update(i, { visible: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
                    Tampilkan di situs
                  </label>
                </div>
                <div>
                  <p className={`${labelCls} mb-2`}>Gambar atau GIF <span className="font-normal text-faint">(opsional)</span></p>
                  <ImageField image={block.image} aspects={[layout.aspect, ASPECTS.original]} thumbClass="h-32 w-44" onChange={(image) => update(i, { image })} hint={`Potongan ${layout.aspect.label} pas untuk tata letak ini.`} />
                  {block.image ? (
                    <button type="button" onClick={() => update(i, { image: undefined })} className="mt-2 text-[12.5px] font-semibold text-faint hover:text-rose-400">
                      Hapus gambar
                    </button>
                  ) : null}
                </div>
              </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  Orders                                                                   */
/* ------------------------------------------------------------------------ */

function OrdersTab({ orders, error, health }: { orders: OrderRow[]; error?: string; health: Health }) {
  const [test, setTest] = useState<string | null>(null);
  const sendTest = async () => {
    setTest('Mengirim…');
    const res = await fetch('/api/admin/email-test', { method: 'POST' }).catch(() => null);
    setTest(res?.ok ? 'Email tes terkirim ke alamat admin.' : 'Email tes gagal. Cek pengaturan SMTP.');
  };
  const labels: Record<string, string> = {
    database: 'Database order (Neon)',
    smtp: 'SMTP',
    resend: 'Resend',
    adminEmail: 'Email admin',
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card title="Order terbaru" sub="50 order terakhir dari form di situs.">
        {error ? (
          <p className="text-[13.5px] text-muted">{error}</p>
        ) : !orders.length ? (
          <p className="text-[13.5px] text-muted">Belum ada order.</p>
        ) : (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="text-faint">
                  <th className="px-2 py-2 font-semibold">Kode</th>
                  <th className="px-2 py-2 font-semibold">Klien</th>
                  <th className="px-2 py-2 font-semibold">Paket</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                  <th className="px-2 py-2 font-semibold">Masuk</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-divider text-ink">
                    <td className="px-2 py-2 font-mono text-[12px]">{o.public_id}</td>
                    <td className="px-2 py-2">{o.client_name}</td>
                    <td className="px-2 py-2 text-muted">{o.package_slug ?? '-'}</td>
                    <td className="px-2 py-2"><span className="rounded-full bg-chipbg px-2 py-0.5 text-[11.5px] font-semibold">{o.status}</span></td>
                    <td className="px-2 py-2 text-muted">{new Date(o.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card title="Status server">
        <ul className="flex list-none flex-col gap-2 p-0 text-[13px]">
          {Object.entries(health).map(([k, v]) => (
            <li key={k} className="flex items-center justify-between gap-3">
              <span className="text-muted">{labels[k] ?? k}</span>
              <span className={v ? 'font-semibold text-emerald-400' : 'font-semibold text-amber-400'}>{v ? 'aktif' : 'belum'}</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={sendTest} className="btn-quiet mt-5 w-full text-[13px]">
          Kirim email tes
        </button>
        {test ? <p className="mt-2 text-[12.5px] text-muted">{test}</p> : null}
      </Card>
    </div>
  );
}
