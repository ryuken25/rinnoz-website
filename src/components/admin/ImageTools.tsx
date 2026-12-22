'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CmsImage } from '@/lib/cms/types';

/**
 * Upload + crop for the admin. Everything heavy happens in the browser: the
 * picked image is cropped on a canvas and encoded twice (≤720px for tiles,
 * ≤1800px for the lightbox) as WebP, falling back to JPEG where the browser
 * cannot encode WebP. The server only stores the bytes. GIFs skip the cropper
 * and go up untouched, because re-encoding would drop the animation.
 */

export type AspectOption = { label: string; value: number | 'original' };

export const ASPECTS = {
  square: { label: '1:1', value: 1 },
  portrait: { label: '4:5', value: 4 / 5 },
  tall: { label: '3:4', value: 3 / 4 },
  landscape: { label: '4:3', value: 4 / 3 },
  wide: { label: '16:9', value: 16 / 9 },
  banner: { label: '16:7', value: 16 / 7 },
  original: { label: 'Asli', value: 'original' as const },
} satisfies Record<string, AspectOption>;

const MAX_GIF = 4 * 1024 * 1024;
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

async function encode(canvas: HTMLCanvasElement): Promise<Blob> {
  const as = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
  const webp = await as('image/webp', 0.86);
  if (webp && webp.type === 'image/webp') return webp;
  const jpeg = await as('image/jpeg', 0.88);
  if (!jpeg) throw new Error('Browser tidak bisa mengolah gambar ini.');
  return jpeg;
}

function render(img: HTMLImageElement, sx: number, sy: number, sw: number, sh: number, maxW: number) {
  const w = Math.round(Math.min(maxW, sw));
  const h = Math.round((w * sh) / sw);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  return encode(canvas);
}

async function upload(parts: Partial<Record<'sm' | 'lg' | 'orig', Blob>>): Promise<CmsImage> {
  const form = new FormData();
  for (const [k, blob] of Object.entries(parts)) {
    if (!blob) continue;
    const ext = blob.type.split('/')[1] ?? 'bin';
    form.append(k, new File([blob], `${k}.${ext}`, { type: blob.type }));
  }
  const res = await fetch('/api/admin/upload', { method: 'POST', body: form });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; image?: CmsImage };
  if (!res.ok || !data.ok || !data.image) throw new Error(data.error ?? `Upload gagal (${res.status}).`);
  return data.image;
}

/* ------------------------------------------------------------------------ */
/*  Cropper                                                                  */
/* ------------------------------------------------------------------------ */

type CropperProps = {
  src: string;
  aspects: AspectOption[];
  onCancel: () => void;
  onDone: (image: CmsImage) => void;
};

function Cropper({ src, aspects, onCancel, onDone }: CropperProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [aspectIdx, setAspectIdx] = useState(0);
  const [boxW, setBoxW] = useState(520);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setNatural({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => setError('Gambar tidak bisa dibuka.');
    img.src = src;
  }, [src]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const opt = aspects[aspectIdx] ?? aspects[0];
  const aspect = !natural ? 1 : opt.value === 'original' ? natural.w / natural.h : opt.value;
  // Fit the frame inside the available width and ~58% of the viewport height.
  const maxH = typeof window === 'undefined' ? 480 : Math.max(240, window.innerHeight * 0.58);
  const fw = Math.min(boxW, maxH * aspect);
  const fh = fw / aspect;
  const cover = natural ? Math.max(fw / natural.w, fh / natural.h) : 1;
  const scale = cover * zoom;

  const clamp = useCallback(
    (x: number, y: number, s = scale) => {
      if (!natural) return { x: 0, y: 0 };
      const mx = Math.max(0, (natural.w * s - fw) / 2);
      const my = Math.max(0, (natural.h * s - fh) / 2);
      return { x: Math.min(mx, Math.max(-mx, x)), y: Math.min(my, Math.max(-my, y)) };
    },
    [natural, scale, fw, fh],
  );

  // Re-clamp when the frame or zoom changes.
  useEffect(() => setOff((o) => clamp(o.x, o.y)), [clamp]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    setOff(clamp(d.ox + e.clientX - d.x, d.oy + e.clientY - d.y));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const save = async () => {
    const img = imgRef.current;
    if (!img || !natural) return;
    setBusy(true);
    setError(null);
    try {
      const sw = fw / scale;
      const sh = fh / scale;
      const sx = (natural.w * scale) / 2 - fw / 2 - off.x;
      const sy = (natural.h * scale) / 2 - fh / 2 - off.y;
      const rect = [Math.max(0, sx / scale), Math.max(0, sy / scale), Math.min(natural.w, sw), Math.min(natural.h, sh)] as const;
      const [lg, sm] = await Promise.all([render(img, ...rect, 1800), render(img, ...rect, 720)]);
      if (lg.size + sm.size > 4 * 1024 * 1024) throw new Error('Hasil crop masih terlalu besar. Coba gambar yang lebih kecil.');
      onDone({ ...(await upload({ sm, lg })), ratio: Number((rect[2] / rect[3]).toFixed(3)) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:p-8" role="dialog" aria-modal="true" aria-label="Crop gambar">
      <div className="w-full max-w-[640px] rounded-[18px] border border-border bg-card p-5 shadow-shad sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-[24px] font-semibold text-ink">Atur potongan</h3>
          <button type="button" onClick={onCancel} className="rounded-full px-3 py-1 text-[13px] text-muted hover:text-ink">
            Batal ✕
          </button>
        </div>
        <p className="mt-1 text-[12.5px] text-faint">Geser gambar untuk mengatur posisi, pakai slider atau scroll untuk zoom.</p>

        {aspects.length > 1 ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {aspects.map((a, i) => (
              <button
                key={a.label}
                type="button"
                onClick={() => {
                  setAspectIdx(i);
                  setZoom(1);
                  setOff({ x: 0, y: 0 });
                }}
                className={`rounded-full border-[1.5px] px-3 py-1 text-[12.5px] font-semibold ${i === aspectIdx ? 'border-accent bg-soft text-accent2' : 'border-border text-muted hover:text-ink'}`}
              >
                {a.label}
              </button>
            ))}
          </div>
        ) : null}

        <div ref={boxRef} className="mt-4 flex w-full justify-center">
          <div
            className="relative cursor-grab touch-none select-none overflow-hidden rounded-[10px] bg-chipbg active:cursor-grabbing"
            style={{ width: fw, height: fh }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={(e) => setZoom((z) => Math.min(4, Math.max(1, z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))))}
          >
            {natural ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
                style={{
                  width: natural.w * scale,
                  height: natural.h * scale,
                  transform: `translate(calc(-50% + ${off.x}px), calc(-50% + ${off.y}px))`,
                }}
              />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-[13px] text-faint">Memuat…</span>
            )}
            {/* rule-of-thirds guide */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, i) => (
                <span key={i} className="border border-white/15" />
              ))}
            </div>
          </div>
        </div>

        <label className="mt-4 flex items-center gap-3 text-[12.5px] text-muted">
          Zoom
          <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-[var(--accent)]" />
        </label>

        {error ? <p className="mt-3 rounded-[10px] bg-notebg px-3 py-2 text-[13px] text-ink">{error}</p> : null}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-quiet text-[13.5px]">
            Batal
          </button>
          <button type="button" onClick={save} disabled={busy || !natural} className="btn-spell text-[13.5px] disabled:opacity-60">
            {busy ? 'Mengunggah…' : 'Pakai gambar ini'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  Picker                                                                   */
/* ------------------------------------------------------------------------ */

type PickerState = { src: string; revoke?: boolean } | null;

/**
 * Hook that owns the hidden file input, GIF upload and the cropper modal.
 * `pick()` opens the file dialog, `recrop(image)` opens the cropper on an
 * image that is already on the site.
 */
export function useImagePicker(aspects: AspectOption[], onImage: (image: CmsImage) => void, allowGif = true) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [crop, setCrop] = useState<PickerState>(null);
  const [status, setStatus] = useState<string | null>(null);

  const close = useCallback(() => {
    setCrop((c) => {
      if (c?.revoke) URL.revokeObjectURL(c.src);
      return null;
    });
  }, []);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setStatus(null);
    if (file.type === 'image/gif') {
      if (!allowGif) return setStatus('GIF tidak bisa dipakai di sini.');
      if (file.size > MAX_GIF) return setStatus('GIF maksimal 4 MB. Kecilkan dulu (misalnya lewat ezgif.com) lalu coba lagi.');
      setStatus('Mengunggah GIF…');
      try {
        onImage(await upload({ orig: file }));
        setStatus(null);
      } catch (err) {
        setStatus(err instanceof Error ? err.message : 'Upload gagal.');
      }
      return;
    }
    if (!ACCEPT.split(',').includes(file.type)) return setStatus('Pakai JPG, PNG, WebP atau GIF.');
    setCrop({ src: URL.createObjectURL(file), revoke: true });
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={allowGif ? ACCEPT : ACCEPT.replace(',image/gif', '')}
      className="hidden"
      onChange={(e) => {
        void onFile(e.target.files?.[0]);
        e.target.value = '';
      }}
    />
  );

  const modal = crop ? (
    <Cropper
      src={crop.src}
      aspects={aspects}
      onCancel={close}
      onDone={(img) => {
        close();
        onImage(img);
      }}
    />
  ) : null;

  return {
    pick: () => inputRef.current?.click(),
    recrop: (image: CmsImage) => !image.gif && setCrop({ src: image.original ?? image.lg }),
    status,
    elements: (
      <>
        {input}
        {modal}
        {status ? <p className="mt-1.5 text-[12.5px] text-accent2">{status}</p> : null}
      </>
    ),
  };
}

/** Thumbnail of a stored image. Plain <img>: these are admin-only previews. */
export function Thumb({ image, className = '' }: { image: CmsImage; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image.gif ? image.lg : image.sm} alt="" loading="lazy" className={`block bg-chipbg object-cover ${className}`} />
  );
}

/** One replaceable image with "Ganti" and "Crop ulang". */
export function ImageField({
  image,
  onChange,
  aspects,
  allowGif = true,
  thumbClass = 'h-40 w-32',
  hint,
}: {
  image?: CmsImage;
  onChange: (image: CmsImage | undefined) => void;
  aspects: AspectOption[];
  allowGif?: boolean;
  thumbClass?: string;
  hint?: string;
}) {
  const picker = useImagePicker(aspects, onChange, allowGif);
  return (
    <div className="flex items-start gap-4">
      {image ? <Thumb image={image} className={`rounded-[10px] border border-border ${thumbClass}`} /> : <div className={`grid place-items-center rounded-[10px] border border-dashed border-border text-[12px] text-faint ${thumbClass}`}>Kosong</div>}
      <div className="flex flex-col items-start gap-2">
        <button type="button" onClick={picker.pick} className="btn-quiet text-[13px]">
          {image ? 'Ganti gambar' : 'Pilih gambar'}
        </button>
        {image && !image.gif ? (
          <button type="button" onClick={() => picker.recrop(image)} className="text-[12.5px] font-semibold text-accent2 hover:underline">
            Crop ulang
          </button>
        ) : null}
        {image?.gif ? <span className="rounded-full bg-chipbg px-2 py-0.5 text-[11px] font-bold text-muted">GIF</span> : null}
        {hint ? <p className="max-w-[26ch] text-[12px] text-faint">{hint}</p> : null}
        {picker.elements}
      </div>
    </div>
  );
}
