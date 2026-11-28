'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CmsCanvas, CmsImage, CmsLayer } from '@/lib/cms/types';
import { CanvasView } from '@/components/cms/CanvasView';
import { ASPECTS, Thumb, useImagePicker } from './ImageTools';

/**
 * Free-form layered editor for "Kanvas" sections. Layers are positioned in
 * percent of the artboard (see `CanvasView`), so what is laid out here scales
 * with the visitor's screen.
 *
 * Mouse: drag to move, 8 handles to resize (Shift keeps the proportions on
 * corners), the round knob to rotate (Shift snaps to 15°). Edges and centres
 * snap to the artboard's edges and middle. Keyboard (when not typing):
 * arrows nudge (Shift = bigger step), Delete removes, Ctrl/Cmd+Z undo,
 * Ctrl/Cmd+Shift+Z or Ctrl+Y redo, Ctrl/Cmd+D duplicate, [ and ] move a layer
 * down or up, Esc deselects.
 */

const ARTBOARDS = [
  { label: '16:9', value: 16 / 9 },
  { label: '21:9', value: 21 / 9 },
  { label: '3:2', value: 3 / 2 },
  { label: '1:1', value: 1 },
  { label: '4:5', value: 4 / 5 },
  { label: '9:16', value: 9 / 16 },
];
const LAYER_IMAGE_ASPECTS = [ASPECTS.original, ASPECTS.square, ASPECTS.portrait, ASPECTS.landscape, ASPECTS.wide];
const SNAP = 1.2; // percent
const MAX_LAYERS = 40;

const round = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const newLayerId = () => `l-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Keep every number inside what the server schema accepts. */
function sanitize(l: CmsLayer): CmsLayer {
  return {
    ...l,
    x: round(clamp(l.x, -100, 200)),
    y: round(clamp(l.y, -100, 200)),
    w: round(clamp(l.w, 0.5, 300)),
    h: round(clamp(l.h, 0.5, 300)),
    rot: round(clamp(l.rot, -180, 180)),
    opacity: round(clamp(l.opacity, 0, 1)),
  };
}

export function defaultCanvas(): CmsCanvas {
  return {
    aspect: 16 / 9,
    bg: '#1b1330',
    layers: [
      { id: newLayerId(), type: 'shape', name: 'Cahaya', shape: 'ellipse', fill: '#7c5cff', x: 58, y: -20, w: 50, h: 90, rot: 0, opacity: 0.35, blend: 'screen' },
      { id: newLayerId(), type: 'text', name: 'Judul', text: 'Judul kanvas', font: 'serif', size: 7, weight: 600, color: '#f6efe2', align: 'left', x: 7, y: 30, w: 60, h: 22, rot: 0, opacity: 1 },
      { id: newLayerId(), type: 'text', name: 'Isi', text: 'Tulis apa saja di sini. Tambah gambar, GIF atau bentuk dari panel kiri.', font: 'sans', size: 1.8, weight: 400, color: '#cfc3e6', align: 'left', x: 7, y: 54, w: 44, h: 16, rot: 0, opacity: 1 },
    ],
  };
}

type Drag =
  | { kind: 'move'; id: string; sx: number; sy: number; orig: CmsLayer }
  | { kind: 'resize'; id: string; sx: number; sy: number; orig: CmsLayer; dx: -1 | 0 | 1; dy: -1 | 0 | 1 }
  | { kind: 'rotate'; id: string; cx: number; cy: number; orig: CmsLayer };

const HANDLES: { dx: -1 | 0 | 1; dy: -1 | 0 | 1; cursor: string }[] = [
  { dx: -1, dy: -1, cursor: 'nwse-resize' },
  { dx: 0, dy: -1, cursor: 'ns-resize' },
  { dx: 1, dy: -1, cursor: 'nesw-resize' },
  { dx: 1, dy: 0, cursor: 'ew-resize' },
  { dx: 1, dy: 1, cursor: 'nwse-resize' },
  { dx: 0, dy: 1, cursor: 'ns-resize' },
  { dx: -1, dy: 1, cursor: 'nesw-resize' },
  { dx: -1, dy: 0, cursor: 'ew-resize' },
];

const input =
  'w-full rounded-[8px] border-[1.5px] border-border bg-inputbg px-2.5 py-1.5 text-[13px] text-ink outline-none focus:border-accent';
const label = 'block text-[11.5px] font-semibold text-muted';
const smallBtn =
  'grid h-7 w-7 flex-none place-items-center rounded-full text-[12px] text-muted transition hover:bg-chipbg hover:text-ink disabled:opacity-30';

export function CanvasEditor({ value, onChange, onClose, title }: { value: CmsCanvas; onChange: (c: CmsCanvas) => void; onClose: () => void; title: string }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [past, setPast] = useState<CmsCanvas[]>([]);
  const [future, setFuture] = useState<CmsCanvas[]>([]);
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');
  const [guides, setGuides] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const boardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const dragStart = useRef<CmsCanvas | null>(null);
  const lastKey = useRef<{ key: string; at: number } | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  /** Record an undo step (coalescing rapid edits of the same field) and apply. */
  const commit = useCallback(
    (next: CmsCanvas, key?: string) => {
      const now = Date.now();
      const coalesce = key && lastKey.current?.key === key && now - lastKey.current.at < 900;
      lastKey.current = key ? { key, at: now } : null;
      if (!coalesce) {
        setPast((p) => [...p.slice(-60), valueRef.current]);
        setFuture([]);
      }
      onChange(next);
    },
    [onChange],
  );

  const undo = useCallback(() => {
    if (!past.length) return;
    setFuture([valueRef.current, ...future]);
    setPast(past.slice(0, -1));
    onChange(past[past.length - 1]);
    lastKey.current = null;
  }, [past, future, onChange]);

  const redo = useCallback(() => {
    if (!future.length) return;
    setPast([...past, valueRef.current]);
    setFuture(future.slice(1));
    onChange(future[0]);
    lastKey.current = null;
  }, [past, future, onChange]);

  const layer = value.layers.find((l) => l.id === selected) ?? null;
  const index = layer ? value.layers.indexOf(layer) : -1;

  const updateLayer = useCallback(
    (id: string, patch: Partial<CmsLayer>, key?: string) => {
      const v = valueRef.current;
      commit({ ...v, layers: v.layers.map((l) => (l.id === id ? sanitize({ ...l, ...patch }) : l)) }, key ? `${id}:${key}` : undefined);
    },
    [commit],
  );

  const addLayer = useCallback(
    (l: CmsLayer) => {
      const v = valueRef.current;
      if (v.layers.length >= MAX_LAYERS) return;
      commit({ ...v, layers: [...v.layers, sanitize(l)] });
      setSelected(l.id);
    },
    [commit],
  );

  const removeLayer = useCallback(
    (id: string) => {
      const v = valueRef.current;
      commit({ ...v, layers: v.layers.filter((l) => l.id !== id) });
      setSelected(null);
    },
    [commit],
  );

  const duplicate = useCallback(
    (id: string) => {
      const v = valueRef.current;
      const src = v.layers.find((l) => l.id === id);
      if (!src || v.layers.length >= MAX_LAYERS) return;
      const copy = sanitize({ ...src, id: newLayerId(), x: src.x + 2, y: src.y + 2, locked: false, name: src.name ? `${src.name} (salinan)`.slice(0, 40) : undefined });
      const at = v.layers.indexOf(src) + 1;
      commit({ ...v, layers: [...v.layers.slice(0, at), copy, ...v.layers.slice(at)] });
      setSelected(copy.id);
    },
    [commit],
  );

  const reorder = useCallback(
    (id: string, to: 'up' | 'down' | 'top' | 'bottom') => {
      const v = valueRef.current;
      const i = v.layers.findIndex((l) => l.id === id);
      if (i < 0) return;
      const list = v.layers.slice();
      const [item] = list.splice(i, 1);
      const j = to === 'top' ? list.length : to === 'bottom' ? 0 : clamp(i + (to === 'up' ? 1 : -1), 0, list.length);
      list.splice(j, 0, item);
      commit({ ...v, layers: list });
    },
    [commit],
  );

  /* ---------------------------------------------------------- pointer */

  const boardRect = () => boardRef.current!.getBoundingClientRect();

  const startMove = (e: React.PointerEvent, l: CmsLayer) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setSelected(l.id);
    if (l.locked) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStart.current = valueRef.current;
    drag.current = { kind: 'move', id: l.id, sx: e.clientX, sy: e.clientY, orig: l };
  };

  const startResize = (e: React.PointerEvent, l: CmsLayer, dx: -1 | 0 | 1, dy: -1 | 0 | 1) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStart.current = valueRef.current;
    drag.current = { kind: 'resize', id: l.id, sx: e.clientX, sy: e.clientY, orig: l, dx, dy };
  };

  const startRotate = (e: React.PointerEvent, l: CmsLayer) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const r = boardRect();
    dragStart.current = valueRef.current;
    drag.current = { kind: 'rotate', id: l.id, cx: r.left + ((l.x + l.w / 2) / 100) * r.width, cy: r.top + ((l.y + l.h / 2) / 100) * r.height, orig: l };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const r = boardRect();
    const v = valueRef.current;
    let patch: Partial<CmsLayer> = {};
    const vGuides: number[] = [];
    const hGuides: number[] = [];

    if (d.kind === 'move') {
      let x = d.orig.x + ((e.clientX - d.sx) / r.width) * 100;
      let y = d.orig.y + ((e.clientY - d.sy) / r.height) * 100;
      if (!e.altKey) {
        // snap left / centre / right edges to the artboard's 0 / 50 / 100
        for (const [edge, off] of [[0, 0], [50, d.orig.w / 2], [100, d.orig.w]] as const) {
          for (const target of [0, 50, 100]) {
            if (Math.abs(x + off - target) < SNAP && (edge === 50 ? target === 50 : true)) {
              x = target - off;
              vGuides.push(target);
            }
          }
        }
        for (const [edge, off] of [[0, 0], [50, d.orig.h / 2], [100, d.orig.h]] as const) {
          for (const target of [0, 50, 100]) {
            if (Math.abs(y + off - target) < SNAP && (edge === 50 ? target === 50 : true)) {
              y = target - off;
              hGuides.push(target);
            }
          }
        }
      }
      patch = { x, y };
    } else if (d.kind === 'resize') {
      const ddx = ((e.clientX - d.sx) / r.width) * 100;
      const ddy = ((e.clientY - d.sy) / r.height) * 100;
      let { x, y, w, h } = d.orig;
      if (d.dx === 1) w = d.orig.w + ddx;
      if (d.dx === -1) {
        w = d.orig.w - ddx;
        x = d.orig.x + ddx;
      }
      if (d.dy === 1) h = d.orig.h + ddy;
      if (d.dy === -1) {
        h = d.orig.h - ddy;
        y = d.orig.y + ddy;
      }
      if (e.shiftKey && d.dx && d.dy) {
        const ratio = d.orig.w / d.orig.h;
        if (Math.abs(ddx) > Math.abs(ddy)) {
          h = w / ratio;
          if (d.dy === -1) y = d.orig.y + d.orig.h - h;
        } else {
          w = h * ratio;
          if (d.dx === -1) x = d.orig.x + d.orig.w - w;
        }
      }
      if (w < 1) {
        if (d.dx === -1) x -= 1 - w;
        w = 1;
      }
      if (h < 1) {
        if (d.dy === -1) y -= 1 - h;
        h = 1;
      }
      patch = { x, y, w, h };
    } else {
      let deg = (Math.atan2(e.clientY - d.cy, e.clientX - d.cx) * 180) / Math.PI + 90;
      if (deg > 180) deg -= 360;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      else if (Math.abs(deg) < 3) deg = 0;
      patch = { rot: deg };
    }
    setGuides({ v: vGuides, h: hGuides });
    // Live update without an undo step; the step is recorded on pointer up.
    onChange({ ...v, layers: v.layers.map((l) => (l.id === d.id ? sanitize({ ...l, ...patch }) : l)) });
  };

  const onPointerUp = () => {
    if (drag.current && dragStart.current && dragStart.current !== valueRef.current) {
      const before = dragStart.current;
      setPast((p) => [...p.slice(-60), before]);
      setFuture([]);
      lastKey.current = null;
    }
    drag.current = null;
    dragStart.current = null;
    setGuides({ v: [], h: [] });
  };

  /* ---------------------------------------------------------- keyboard */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.closest('input, textarea, select, [contenteditable]');
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        if (typing) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        if (typing) return;
        e.preventDefault();
        redo();
        return;
      }
      if (typing) return;
      if (e.key === 'Escape') {
        if (selected) setSelected(null);
        else onClose();
        return;
      }
      const l = valueRef.current.layers.find((x) => x.id === selected);
      if (!l) return;
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicate(l.id);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removeLayer(l.id);
      } else if (e.key === ']') reorder(l.id, 'up');
      else if (e.key === '[') reorder(l.id, 'down');
      else if (e.key.startsWith('Arrow') && !l.locked) {
        e.preventDefault();
        const step = e.shiftKey ? 5 : 0.5;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateLayer(l.id, { x: l.x + dx, y: l.y + dy }, 'nudge');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, undo, redo, duplicate, removeLayer, reorder, updateLayer, onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  /* ---------------------------------------------------------- adding */

  const addImage = useImagePicker(LAYER_IMAGE_ASPECTS, (image: CmsImage) => {
    const probe = new window.Image();
    const place = (ratio: number) => {
      const v = valueRef.current;
      const w = 40;
      const h = (w * v.aspect) / ratio;
      addLayer({ id: newLayerId(), type: 'image', name: image.gif ? 'GIF' : 'Gambar', image, fit: 'cover', x: 50 - w / 2, y: clamp(50 - h / 2, -20, 80), w, h: clamp(h, 2, 200), rot: 0, opacity: 1 });
    };
    probe.onload = () => place(probe.naturalWidth / probe.naturalHeight || 1);
    probe.onerror = () => place(1);
    probe.src = image.sm;
  });

  const addText = () =>
    addLayer({ id: newLayerId(), type: 'text', name: 'Teks', text: 'Teks baru', font: 'serif', size: 5, weight: 600, color: '#f6efe2', align: 'left', x: 30, y: 40, w: 40, h: 14, rot: 0, opacity: 1 });
  const addShape = (shape: 'rect' | 'ellipse') => {
    const v = valueRef.current;
    const w = 20;
    addLayer({ id: newLayerId(), type: 'shape', name: shape === 'rect' ? 'Persegi' : 'Lingkaran', shape, fill: '#e2b85c', radius: shape === 'rect' ? 1 : undefined, x: 40, y: 50 - (w * v.aspect) / 2, w, h: w * v.aspect, rot: 0, opacity: 1 });
  };

  const replaceImage = useImagePicker(LAYER_IMAGE_ASPECTS, (image: CmsImage) => {
    if (layer) updateLayer(layer.id, { image });
  });

  /* ---------------------------------------------------------- render */

  const reversed = useMemo(() => value.layers.map((l, i) => ({ l, i })).reverse(), [value.layers]);

  return (
    <div className="fixed inset-0 z-[85] flex flex-col bg-[var(--bg-solid)]" role="dialog" aria-modal="true" aria-label={`Editor kanvas: ${title}`}>
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-navbg px-3 py-2 sm:px-4">
        <span className="mr-2 font-display text-[20px] font-semibold text-ink">Kanvas</span>
        <span className="hidden max-w-[22ch] truncate text-[12.5px] text-faint md:inline">{title}</span>
        <span className="mx-1 hidden h-5 w-px bg-[var(--divider)] sm:block" />
        <button type="button" className={smallBtn} onClick={undo} disabled={!past.length} aria-label="Undo" title="Undo (Ctrl+Z)">↶</button>
        <button type="button" className={smallBtn} onClick={redo} disabled={!future.length} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">↷</button>
        <span className="mx-1 h-5 w-px bg-[var(--divider)]" />
        <label className="flex items-center gap-1.5 text-[12px] text-muted">
          Ukuran
          <select
            className="rounded-[8px] border-[1.5px] border-border bg-inputbg px-2 py-1 text-[12.5px] text-ink"
            value={ARTBOARDS.find((a) => Math.abs(a.value - value.aspect) < 0.01)?.label ?? 'custom'}
            onChange={(e) => {
              const a = ARTBOARDS.find((x) => x.label === e.target.value);
              if (a) commit({ ...value, aspect: a.value });
            }}
          >
            {ARTBOARDS.map((a) => (
              <option key={a.label} value={a.label}>{a.label}</option>
            ))}
            {!ARTBOARDS.some((a) => Math.abs(a.value - value.aspect) < 0.01) ? <option value="custom">custom</option> : null}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-[12px] text-muted">
          Latar
          <input type="color" value={value.bg ?? '#000000'} onChange={(e) => commit({ ...value, bg: e.target.value }, 'bg')} className="h-7 !w-9 flex-none cursor-pointer rounded-[6px] border border-border bg-transparent p-0.5" />
          {value.bg ? (
            <button type="button" className="text-[11.5px] text-faint hover:text-ink" onClick={() => commit({ ...value, bg: undefined })}>transparan</button>
          ) : null}
        </label>
        <span className="mx-1 h-5 w-px bg-[var(--divider)]" />
        <div className="flex rounded-full border border-border p-0.5 text-[12px]" role="group" aria-label="Pratinjau layar">
          {(['desktop', 'phone'] as const).map((d) => (
            <button key={d} type="button" onClick={() => setDevice(d)} aria-pressed={device === d} className={`rounded-full px-2.5 py-0.5 font-semibold ${device === d ? 'bg-soft text-accent2' : 'text-muted'}`}>
              {d === 'desktop' ? 'Desktop' : 'HP'}
            </button>
          ))}
        </div>
        <button type="button" onClick={onClose} className="btn-spell ml-auto !px-5 !py-1.5 text-[13px]">
          Selesai
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* tools */}
        <div className="flex flex-none gap-2 overflow-x-auto border-b border-border p-2 lg:w-[132px] lg:flex-col lg:border-b-0 lg:border-r lg:p-3">
          <p className="hidden text-[11px] font-bold uppercase tracking-[.14em] text-faint lg:block">Tambah</p>
          <ToolButton onClick={addText} icon="T" label="Teks" />
          <ToolButton onClick={addImage.pick} icon="▣" label="Gambar / GIF" />
          <ToolButton onClick={() => addShape('rect')} icon="■" label="Persegi" />
          <ToolButton onClick={() => addShape('ellipse')} icon="●" label="Lingkaran" />
          <div className="hidden lg:block">{addImage.elements}</div>
          <p className="mt-auto hidden text-[10.5px] leading-snug text-faint lg:block">
            Shift = kunci proporsi / putar per 15°. Alt = matikan snap. [ ] = urutan layer.
          </p>
        </div>
        <div className="lg:hidden">{addImage.elements}</div>

        {/* stage */}
        <div
          className="relative min-h-[300px] flex-1 overflow-auto bg-[repeating-conic-gradient(var(--chipbg)_0%_25%,transparent_0%_50%)] [background-size:22px_22px] p-4 sm:p-8"
          onPointerDown={() => setSelected(null)}
        >
          <div className="mx-auto" style={{ maxWidth: device === 'phone' ? 390 : Math.min(1100, 640 * value.aspect) }}>
            <div
              ref={boardRef}
              className="relative touch-none select-none shadow-shad outline outline-1 outline-[var(--border)]"
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <CanvasView
                canvas={value}
                showHidden
                className="!overflow-visible"
                layerProps={(l) => ({
                  onPointerDown: (e) => {
                    if (l.hidden) return;
                    startMove(e, l);
                  },
                  onDoubleClick: () => {
                    if (l.type === 'text') document.getElementById('canvas-text-input')?.focus();
                  },
                  style: { ...layerStyleCursor(l) },
                  'aria-label': l.name ?? l.type,
                })}
              >
                {/* artboard edge so overflowing layers read as outside */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ boxShadow: '0 0 0 4000px rgba(10,6,20,.6)' }} />
                {guides.v.map((g) => (
                  <div key={`v${g}`} className="pointer-events-none absolute inset-y-0 w-px bg-[#ff4fa3]" style={{ left: `${g}%` }} />
                ))}
                {guides.h.map((g) => (
                  <div key={`h${g}`} className="pointer-events-none absolute inset-x-0 h-px bg-[#ff4fa3]" style={{ top: `${g}%` }} />
                ))}
                {layer && !layer.hidden ? (
                  <div
                    className="pointer-events-none absolute"
                    style={{ left: `${layer.x}%`, top: `${layer.y}%`, width: `${layer.w}%`, height: `${layer.h}%`, transform: layer.rot ? `rotate(${layer.rot}deg)` : undefined }}
                  >
                    <div className="absolute inset-0 outline outline-[1.5px] outline-[#4fc3ff]" />
                    {!layer.locked ? (
                      <>
                        {HANDLES.map((hd) => (
                          <span
                            key={`${hd.dx}${hd.dy}`}
                            onPointerDown={(e) => startResize(e, layer, hd.dx, hd.dy)}
                            className="pointer-events-auto absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-[2px] border border-[#4fc3ff] bg-white"
                            style={{ left: `${(hd.dx + 1) * 50}%`, top: `${(hd.dy + 1) * 50}%`, cursor: hd.cursor }}
                          />
                        ))}
                        <span className="absolute left-1/2 top-0 h-5 w-px -translate-y-full bg-[#4fc3ff]" />
                        <span
                          onPointerDown={(e) => startRotate(e, layer)}
                          title="Putar"
                          className="pointer-events-auto absolute left-1/2 top-0 h-3.5 w-3.5 -translate-x-1/2 -translate-y-[28px] cursor-grab rounded-full border border-[#4fc3ff] bg-white"
                        />
                      </>
                    ) : null}
                  </div>
                ) : null}
              </CanvasView>
            </div>
            <p className="mt-3 text-center text-[11.5px] text-faint">
              {device === 'phone' ? 'Pratinjau lebar HP (390px). Semua layer mengecil bareng, teks paling kecil 10px biar tetap terbaca.' : 'Bagian gelap di luar papan tidak tampil di situs.'}
            </p>
          </div>
        </div>

        {/* layers + properties */}
        <aside className="flex max-h-[45vh] flex-none flex-col overflow-y-auto border-t border-border lg:max-h-none lg:w-[320px] lg:border-l lg:border-t-0">
          <div className="border-b border-border p-3">
            <p className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-[.14em] text-faint">
              Layer <span className="font-semibold normal-case tracking-normal">{value.layers.length}/{MAX_LAYERS}</span>
            </p>
            {!value.layers.length ? <p className="text-[12.5px] text-faint">Belum ada layer. Tambah dari panel kiri.</p> : null}
            <ul className="flex list-none flex-col gap-1 p-0">
              {reversed.map(({ l, i }) => (
                <li key={l.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelected(l.id)}
                    onKeyDown={(e) => e.key === 'Enter' && setSelected(l.id)}
                    className={`flex items-center gap-2 rounded-[10px] px-2 py-1.5 text-[12.5px] ${l.id === selected ? 'bg-soft text-ink' : 'text-muted hover:bg-chipbg'}`}
                  >
                    <LayerIcon layer={l} />
                    <span className={`min-w-0 flex-1 truncate ${l.hidden ? 'line-through opacity-60' : ''}`}>{l.name || (l.type === 'text' ? l.text?.slice(0, 24) : l.type)}</span>
                    <button type="button" className={smallBtn} title={l.hidden ? 'Tampilkan' : 'Sembunyikan'} aria-label={l.hidden ? 'Tampilkan' : 'Sembunyikan'} onClick={(e) => { e.stopPropagation(); updateLayer(l.id, { hidden: !l.hidden || undefined }); }}>
                      {l.hidden ? '◌' : '◉'}
                    </button>
                    <button type="button" className={smallBtn} title={l.locked ? 'Buka kunci' : 'Kunci'} aria-label={l.locked ? 'Buka kunci' : 'Kunci'} onClick={(e) => { e.stopPropagation(); updateLayer(l.id, { locked: !l.locked || undefined }); }}>
                      {l.locked ? '🔒' : '🔓'}
                    </button>
                    <button type="button" className={smallBtn} title="Naik" aria-label="Naikkan layer" disabled={i === value.layers.length - 1} onClick={(e) => { e.stopPropagation(); reorder(l.id, 'up'); }}>↑</button>
                    <button type="button" className={smallBtn} title="Turun" aria-label="Turunkan layer" disabled={i === 0} onClick={(e) => { e.stopPropagation(); reorder(l.id, 'down'); }}>↓</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {layer ? (
            <div className="flex flex-col gap-3 p-3">
              <div className="flex items-center gap-1.5">
                <input className={input} value={layer.name ?? ''} maxLength={40} placeholder="Nama layer" onChange={(e) => updateLayer(layer.id, { name: e.target.value || undefined }, 'name')} />
                <button type="button" className={smallBtn} title="Duplikat (Ctrl+D)" aria-label="Duplikat" onClick={() => duplicate(layer.id)}>⧉</button>
                <button type="button" className={`${smallBtn} hover:!text-rose-400`} title="Hapus (Delete)" aria-label="Hapus layer" onClick={() => removeLayer(layer.id)}>✕</button>
              </div>

              {layer.type === 'text' ? (
                <>
                  <label className={label}>
                    Teks
                    <textarea id="canvas-text-input" className={`${input} mt-1 min-h-[72px] resize-y`} maxLength={600} value={layer.text ?? ''} onChange={(e) => updateLayer(layer.id, { text: e.target.value }, 'text')} />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className={label}>
                      Font
                      <select className={`${input} mt-1`} value={layer.font ?? 'serif'} onChange={(e) => updateLayer(layer.id, { font: e.target.value as 'serif' | 'sans' })}>
                        <option value="serif">Serif (judul)</option>
                        <option value="sans">Sans (isi)</option>
                      </select>
                    </label>
                    <label className={label}>
                      Tebal
                      <select className={`${input} mt-1`} value={layer.weight ?? 400} onChange={(e) => updateLayer(layer.id, { weight: Number(e.target.value) as 400 | 600 | 700 })}>
                        <option value={400}>Normal</option>
                        <option value={600}>Semi</option>
                        <option value={700}>Tebal</option>
                      </select>
                    </label>
                  </div>
                  <Slider label="Ukuran teks" value={layer.size ?? 4} min={0.5} max={30} step={0.1} onChange={(size) => updateLayer(layer.id, { size }, 'size')} />
                  <div className="flex items-center gap-2">
                    <input type="color" aria-label="Warna teks" value={layer.color ?? '#f6efe2'} onChange={(e) => updateLayer(layer.id, { color: e.target.value }, 'color')} className="h-8 !w-10 flex-none cursor-pointer rounded-[6px] border border-border bg-transparent p-0.5" />
                    <div className="flex rounded-full border border-border p-0.5" role="group" aria-label="Rata teks">
                      {(['left', 'center', 'right'] as const).map((a) => (
                        <button key={a} type="button" aria-pressed={(layer.align ?? 'left') === a} onClick={() => updateLayer(layer.id, { align: a })} className={`rounded-full px-2.5 py-0.5 text-[12px] ${(layer.align ?? 'left') === a ? 'bg-soft text-accent2' : 'text-muted'}`}>
                          {a === 'left' ? 'Kiri' : a === 'center' ? 'Tengah' : 'Kanan'}
                        </button>
                      ))}
                    </div>
                    <label className="ml-auto flex items-center gap-1 text-[12px] text-muted">
                      <input type="checkbox" checked={Boolean(layer.italic)} onChange={(e) => updateLayer(layer.id, { italic: e.target.checked || undefined })} className="accent-[var(--accent)]" />
                      Miring
                    </label>
                  </div>
                </>
              ) : null}

              {layer.type === 'image' ? (
                <>
                  <div className="flex items-center gap-3">
                    {layer.image ? <Thumb image={layer.image} className="h-16 w-16 rounded-[8px] border border-border" /> : null}
                    <div className="flex flex-col items-start gap-1">
                      <button type="button" className="btn-quiet !px-3 !py-1 text-[12px]" onClick={replaceImage.pick}>Ganti gambar</button>
                      {layer.image && !layer.image.gif ? (
                        <button type="button" className="text-[12px] font-semibold text-accent2 hover:underline" onClick={() => layer.image && replaceImage.recrop(layer.image)}>Crop ulang</button>
                      ) : null}
                    </div>
                  </div>
                  {replaceImage.elements}
                  <label className={label}>
                    Isi kotak
                    <select className={`${input} mt-1`} value={layer.fit ?? 'cover'} onChange={(e) => updateLayer(layer.id, { fit: e.target.value as 'cover' | 'contain' })}>
                      <option value="cover">Penuh (terpotong)</option>
                      <option value="contain">Utuh (tidak terpotong)</option>
                    </select>
                  </label>
                </>
              ) : null}

              {layer.type === 'shape' ? (
                <div className="flex items-center gap-2">
                  <input type="color" aria-label="Warna bentuk" value={layer.fill ?? '#7c5cff'} onChange={(e) => updateLayer(layer.id, { fill: e.target.value }, 'fill')} className="h-8 !w-10 flex-none cursor-pointer rounded-[6px] border border-border bg-transparent p-0.5" />
                  <select className={input} value={layer.shape ?? 'rect'} onChange={(e) => updateLayer(layer.id, { shape: e.target.value as 'rect' | 'ellipse' })}>
                    <option value="rect">Persegi</option>
                    <option value="ellipse">Lingkaran / oval</option>
                  </select>
                </div>
              ) : null}

              {layer.type !== 'text' && layer.shape !== 'ellipse' ? (
                <Slider label="Sudut membulat" value={layer.radius ?? 0} min={0} max={50} step={0.1} onChange={(radius) => updateLayer(layer.id, { radius: radius || undefined }, 'radius')} />
              ) : null}

              <div className="grid grid-cols-4 gap-1.5 border-t border-divider pt-3">
                {(['x', 'y', 'w', 'h'] as const).map((k) => (
                  <label key={k} className={label}>
                    {k === 'w' ? 'Lebar' : k === 'h' ? 'Tinggi' : k.toUpperCase()}
                    <input type="number" step={0.5} className={`${input} mt-1 !px-1.5`} value={round(layer[k])} onChange={(e) => updateLayer(layer.id, { [k]: Number(e.target.value) || 0 }, k)} />
                  </label>
                ))}
              </div>
              <Slider label="Putar" value={layer.rot} min={-180} max={180} step={1} unit="°" onChange={(rot) => updateLayer(layer.id, { rot }, 'rot')} />
              <Slider label="Opacity" value={Math.round(layer.opacity * 100)} min={0} max={100} step={1} unit="%" onChange={(o) => updateLayer(layer.id, { opacity: o / 100 }, 'opacity')} />
              <div className="grid grid-cols-2 gap-2">
                <label className={label}>
                  Blend
                  <select className={`${input} mt-1`} value={layer.blend ?? 'normal'} onChange={(e) => updateLayer(layer.id, { blend: e.target.value === 'normal' ? undefined : (e.target.value as CmsLayer['blend']) })}>
                    <option value="normal">Normal</option>
                    <option value="multiply">Multiply</option>
                    <option value="screen">Screen</option>
                    <option value="overlay">Overlay</option>
                    <option value="soft-light">Soft light</option>
                  </select>
                </label>
                <label className="mt-5 flex items-center gap-1.5 text-[12px] text-muted">
                  <input type="checkbox" checked={Boolean(layer.shadow)} onChange={(e) => updateLayer(layer.id, { shadow: e.target.checked || undefined })} className="accent-[var(--accent)]" />
                  Bayangan
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5 border-t border-divider pt-3">
                <button type="button" className="btn-quiet !px-3 !py-1 text-[12px]" onClick={() => reorder(layer.id, 'top')} disabled={index === value.layers.length - 1}>Paling atas</button>
                <button type="button" className="btn-quiet !px-3 !py-1 text-[12px]" onClick={() => reorder(layer.id, 'bottom')} disabled={index === 0}>Paling bawah</button>
                <button type="button" className="btn-quiet !px-3 !py-1 text-[12px]" onClick={() => updateLayer(layer.id, { x: 50 - layer.w / 2 })}>Tengah horizontal</button>
                <button type="button" className="btn-quiet !px-3 !py-1 text-[12px]" onClick={() => updateLayer(layer.id, { y: 50 - layer.h / 2 })}>Tengah vertikal</button>
              </div>
            </div>
          ) : (
            <p className="p-3 text-[12.5px] text-faint">Klik layer di papan atau di daftar untuk mengatur posisi, ukuran, warna dan lainnya.</p>
          )}
        </aside>
      </div>
    </div>
  );
}

function layerStyleCursor(l: CmsLayer): React.CSSProperties {
  return { cursor: l.hidden ? 'default' : l.locked ? 'not-allowed' : 'move' };
}

function ToolButton({ onClick, icon, label: text }: { onClick: () => void; icon: string; label: string }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-none items-center gap-2 rounded-[10px] border border-border bg-inputbg px-3 py-2 text-left text-[12.5px] font-semibold text-muted transition hover:border-accent hover:text-ink lg:w-full">
      <span aria-hidden="true" className="grid h-6 w-6 place-items-center rounded-[6px] bg-chipbg font-display text-[14px] text-accent2">{icon}</span>
      {text}
    </button>
  );
}

function LayerIcon({ layer }: { layer: CmsLayer }) {
  if (layer.type === 'image' && layer.image) return <Thumb image={layer.image} className="h-6 w-6 flex-none rounded-[4px]" />;
  return (
    <span aria-hidden="true" className="grid h-6 w-6 flex-none place-items-center overflow-hidden rounded-[4px] bg-chipbg text-[11px] font-bold text-accent2" style={{ containerType: 'inline-size' }}>
      {layer.type === 'text' ? 'T' : <span className="block h-3.5 w-3.5" style={{ background: layer.fill, borderRadius: layer.shape === 'ellipse' ? '50%' : 2 }} />}
    </span>
  );
}

function Slider({ label: text, value, min, max, step, unit = '', onChange }: { label: string; value: number; min: number; max: number; step: number; unit?: string; onChange: (n: number) => void }) {
  return (
    <label className={label}>
      <span className="flex justify-between">
        {text}
        <span className="font-normal text-faint">{round(value)}{unit}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-[var(--accent)]" />
    </label>
  );
}

