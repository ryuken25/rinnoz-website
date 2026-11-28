'use client';

import Image from 'next/image';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import type { CmsCanvas, CmsLayer } from '@/lib/cms/types';

/**
 * Renders a free-form canvas block (the "Kanvas" section type in /admin).
 * Shared by the public page and the editor so what the admin sees is exactly
 * what visitors get.
 *
 * Every measurement is relative: positions and sizes in percent of the
 * artboard, text size and corner radius in `cqw` (percent of the artboard's
 * width, via `container-type: inline-size`). The artboard therefore scales
 * like one picture from a wide desktop down to a phone, with no layout shift
 * and no JavaScript.
 */

export function layerStyle(l: CmsLayer): CSSProperties {
  return {
    position: 'absolute',
    left: `${l.x}%`,
    top: `${l.y}%`,
    width: `${l.w}%`,
    height: `${l.h}%`,
    transform: l.rot ? `rotate(${l.rot}deg)` : undefined,
    opacity: l.opacity,
    mixBlendMode: l.blend && l.blend !== 'normal' ? l.blend : undefined,
    filter: l.shadow ? 'drop-shadow(0 1.2cqw 2.4cqw rgba(0,0,0,.45))' : undefined,
  };
}

export function LayerContent({ layer, eager }: { layer: CmsLayer; eager?: boolean }) {
  const radius = layer.shape === 'ellipse' ? '50%' : layer.radius ? `${layer.radius}cqw` : undefined;

  if (layer.type === 'image') {
    if (!layer.image) return <div className="h-full w-full bg-chipbg" style={{ borderRadius: radius }} />;
    return (
      <div className="relative h-full w-full overflow-hidden" style={{ borderRadius: radius }}>
        <Image
          src={layer.w < 25 && !layer.image.gif ? layer.image.sm : layer.image.lg}
          alt={layer.name ?? ''}
          fill
          draggable={false}
          unoptimized={layer.image.gif}
          loading={eager ? 'eager' : 'lazy'}
          sizes={`${Math.min(100, Math.round(layer.w))}vw`}
          className={layer.fit === 'contain' ? 'object-contain' : 'object-cover'}
        />
      </div>
    );
  }

  if (layer.type === 'shape') {
    return <div className="h-full w-full" style={{ background: layer.fill ?? '#7c5cff', borderRadius: radius }} />;
  }

  return (
    <div
      className="h-full w-full whitespace-pre-wrap break-words"
      style={{
        fontFamily: layer.font === 'sans' ? 'var(--font-sans), system-ui, sans-serif' : 'var(--font-serif), Georgia, serif',
        // Scales with the artboard, but never below 10px so small print stays
        // readable on phones (the editor's phone preview shows the same).
        fontSize: `max(${layer.size ?? 4}cqw, 10px)`,
        fontWeight: layer.weight ?? (layer.font === 'sans' ? 400 : 600),
        fontStyle: layer.italic ? 'italic' : undefined,
        textAlign: layer.align ?? 'left',
        color: layer.color ?? '#f6efe2',
        lineHeight: layer.font === 'sans' ? 1.45 : 1.08,
      }}
    >
      {layer.text ?? ''}
    </div>
  );
}

type Props = {
  canvas: CmsCanvas;
  className?: string;
  /** Editor hook: extra props per layer (pointer handlers, data attributes). */
  layerProps?: (layer: CmsLayer, index: number) => HTMLAttributes<HTMLDivElement>;
  /** Show hidden layers faintly (editor) instead of omitting them. */
  showHidden?: boolean;
  children?: ReactNode;
};

export function CanvasView({ canvas, className = '', layerProps, showHidden, children }: Props) {
  return (
    <div
      className={`relative w-full overflow-hidden ${className}`}
      style={{ aspectRatio: String(canvas.aspect), containerType: 'inline-size', background: canvas.bg }}
    >
      {canvas.layers.map((layer, i) => {
        if (layer.hidden && !showHidden) return null;
        const style = layerStyle(layer);
        if (layer.hidden) style.opacity = 0.18;
        const extra = layerProps?.(layer, i);
        return (
          <div key={layer.id} {...extra} style={{ ...style, ...extra?.style }}>
            <LayerContent layer={layer} eager={i < 2} />
          </div>
        );
      })}
      {children}
    </div>
  );
}
