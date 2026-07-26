'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { priceSheetImage } from '@/content/gallery';
import {
  MAX_CHARACTERS,
  MIN_CHARACTERS,
  STYLE_KEYS,
  estimate,
  pricing,
  type BackgroundKey,
  type CropKey,
  type StyleKey,
} from '@/content/pricing';
import { useI18n } from '@/i18n/useI18n';

/** Paired to `pricing[style]` **by index** — see the note in `content/pricing.ts`. */
type TierCopy = { name: string; desc: string };

const BACKGROUNDS: readonly BackgroundKey[] = ['Simple', 'Complex'] as const;

/** Dictionary keys are lower-case (`pricing.tabs.chibi`); the data keys are not. */
const dictKey = (style: StyleKey) => style.toLowerCase();

const pill = (active: boolean, size: 'lg' | 'sm') =>
  [
    'rounded-pill font-semibold transition-colors',
    size === 'lg' ? 'px-[18px] py-2 text-[13.5px]' : 'px-3 py-[5px] text-[11.5px]',
    active
      ? 'border-[1.5px] border-accent bg-soft font-bold text-accent2'
      : 'border-[1.5px] border-border bg-inputbg text-muted hover:text-ink',
  ].join(' ');

type Props = {
  /** Hands the fully-resolved selection to the order flow. */
  onOrder: (style: StyleKey, crop: CropKey, characters: number, background: BackgroundKey) => void;
};

export function PricingSection({ onOrder }: Props) {
  const { t, ta } = useI18n();
  const [style, setStyle] = useState<StyleKey>('Chibi');
  const [tierIndex, setTierIndex] = useState(0);
  const [characters, setCharacters] = useState(MIN_CHARACTERS);
  const [background, setBackground] = useState<BackgroundKey>('Simple');

  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const previewRef = useRef<HTMLDivElement>(null);
  const skipFirstPreviewTween = useRef(true);

  const tiers = pricing[style];
  const tier = tiers[Math.min(tierIndex, tiers.length - 1)];
  const tierCopy = ta<TierCopy>(`pricing.tiers.${dictKey(style)}`);
  const activeCopy = tierCopy[Math.min(tierIndex, tiers.length - 1)];
  const notes = ta<string>('pricing.notes');
  const total = estimate(style, tier.type, characters, background);

  // Re-animate the preview whenever the selection changes, never on mount.
  useEffect(() => {
    if (skipFirstPreviewTween.current) {
      skipFirstPreviewTween.current = false;
      return;
    }
    const el = previewRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const tween = gsap.fromTo(
      el,
      { y: 10, opacity: 0.3, scale: 0.985 },
      { y: 0, opacity: 1, scale: 1, duration: 0.4, ease: 'power2.out' },
    );
    return () => {
      tween.kill();
      gsap.set(el, { y: 0, opacity: 1, scale: 1 });
    };
  }, [style, tierIndex]);

  const selectStyle = (next: StyleKey) => {
    setStyle(next);
    setTierIndex(0);
  };

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = STYLE_KEYS.length - 1;
    let next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = i === last ? 0 : i + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = i === 0 ? last : i - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next < 0) return;

    event.preventDefault();
    selectStyle(STYLE_KEYS[next]);
    tabRefs.current[next]?.focus();
  };

  const clampCharacters = (value: number) =>
    setCharacters(Math.min(MAX_CHARACTERS, Math.max(MIN_CHARACTERS, value)));

  const onSpinKeyDown = (event: React.KeyboardEvent<HTMLSpanElement>) => {
    const { key } = event;
    if (key === 'ArrowUp' || key === 'ArrowRight') clampCharacters(characters + 1);
    else if (key === 'ArrowDown' || key === 'ArrowLeft') clampCharacters(characters - 1);
    else if (key === 'Home') clampCharacters(MIN_CHARACTERS);
    else if (key === 'End') clampCharacters(MAX_CHARACTERS);
    else return;
    event.preventDefault();
  };

  const charsLabelId = `${baseId}-chars`;
  const bgLabelId = `${baseId}-bg`;
  const panelId = `${baseId}-panel`;
  const charsLabel = t('pricing.estimator.chars');

  return (
    <section
      id="pricing"
      className="mx-auto max-w-[1120px] border-t border-divider px-5 py-9 sm:px-8 md:py-16 lg:px-20"
    >
      <div data-anim="up">
        <p className="text-[11.5px] font-bold uppercase tracking-[.12em] text-accent md:text-xs">
          {t('pricing.eyebrow')}
        </p>
        <h2 className="mt-2 text-[22px] font-bold tracking-[-0.01em] text-ink md:text-[28px]">
          {t('pricing.title')}
        </h2>
        <p className="mt-1 text-[13.5px] text-muted md:text-[15px]">{t('pricing.intro')}</p>
      </div>

      <div
        data-anim="up"
        className="mt-[18px] grid gap-4 md:mt-[26px] lg:grid-cols-[1fr_380px] lg:items-start lg:gap-6"
      >
        <div className="rounded-2xl border border-border bg-card p-5 md:px-[26px] md:py-[22px]">
          <div role="tablist" aria-label={t('pricing.title')} className="flex flex-wrap items-center gap-2">
            {STYLE_KEYS.map((key, i) => {
              const active = key === style;
              return (
                <button
                  key={key}
                  ref={(node) => {
                    tabRefs.current[i] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${dictKey(key)}`}
                  aria-selected={active}
                  aria-controls={panelId}
                  tabIndex={active ? 0 : -1}
                  onClick={() => selectStyle(key)}
                  onKeyDown={(event) => onTabKeyDown(event, i)}
                  className={pill(active, 'lg')}
                >
                  {t(`pricing.tabs.${dictKey(key)}`)}
                </button>
              );
            })}
            <span className="ml-auto text-xs text-faint2">{t('pricing.hint')} →</span>
          </div>

          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${dictKey(style)}`}
            className="mt-1.5 flex flex-col"
          >
            {tiers.map((row, i) => {
              const selected = i === tierIndex;
              const rowCopy = tierCopy[i];
              return (
                <button
                  key={row.type}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTierIndex(i)}
                  // `bg-soft` alone reads as barely-there against `bg-chipbg`
                  // hover, so the selected row also gets an inset accent bar.
                  className={`-mx-3 flex items-baseline justify-between gap-4 rounded-[10px] border-t border-divider px-3 py-3.5 text-left transition-colors ${
                    selected
                      ? 'bg-soft shadow-[inset_2px_0_0_0_var(--accent)]'
                      : 'hover:bg-chipbg'
                  }`}
                >
                  <span>
                    <span className="block text-[14px] font-semibold text-ink md:text-[15px]">
                      {rowCopy?.name ?? row.type}
                    </span>
                    <span className="text-xs text-faint md:text-[13px]">{rowCopy?.desc ?? ''}</span>
                  </span>
                  <span className="flex-none text-right">
                    <span className="block text-[15.5px] font-bold text-ink md:text-[17px]">
                      {row.usdLabel}
                    </span>
                    <span className="text-[11.5px] text-faint md:text-[12.5px]">{row.idrLabel}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div ref={previewRef} className="rounded-2xl border border-border bg-card p-2.5 shadow-shad">
          <div className="relative aspect-square w-full overflow-hidden rounded-[10px] bg-chipbg">
            <Image
              src={tier.img}
              alt={activeCopy?.name ?? tier.type}
              fill
              sizes="(min-width: 1024px) 360px, (min-width: 640px) 60vw, 90vw"
              className="object-cover"
            />
          </div>

          <div className="flex items-baseline justify-between gap-3 px-1.5 pb-1 pt-3.5">
            <span>
              <span className="block text-[15px] font-bold text-ink">
                {activeCopy?.name ?? tier.type}
              </span>
              <span className="text-[12.5px] text-faint">{activeCopy?.desc ?? ''}</span>
            </span>
            <span className="flex-none text-right">
              <span className="block text-[17px] font-bold text-ink">{tier.usdLabel}</span>
              <span className="text-xs text-faint">{tier.idrLabel}</span>
            </span>
          </div>

          <div className="flex flex-col gap-2.5 px-1.5 pb-0.5 pt-1.5">
            <div className="flex items-center justify-between gap-2.5">
              <span id={charsLabelId} className="text-[12.5px] text-muted">
                {charsLabel}
              </span>
              <span role="group" aria-labelledby={charsLabelId} className="inline-flex items-center gap-3">
                <button
                  type="button"
                  aria-label={`− ${charsLabel}`}
                  disabled={characters <= MIN_CHARACTERS}
                  onClick={() => clampCharacters(characters - 1)}
                  className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-pill border-[1.5px] border-border bg-inputbg text-sm font-bold text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-muted"
                >
                  <span aria-hidden="true">−</span>
                </button>
                <span
                  role="spinbutton"
                  tabIndex={0}
                  aria-labelledby={charsLabelId}
                  aria-valuenow={characters}
                  aria-valuemin={MIN_CHARACTERS}
                  aria-valuemax={MAX_CHARACTERS}
                  onKeyDown={onSpinKeyDown}
                  className="min-w-[1ch] text-center text-sm font-bold text-ink"
                >
                  {characters}
                </span>
                <button
                  type="button"
                  aria-label={`+ ${charsLabel}`}
                  disabled={characters >= MAX_CHARACTERS}
                  onClick={() => clampCharacters(characters + 1)}
                  className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-pill border-[1.5px] border-border bg-inputbg text-sm font-bold text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-muted"
                >
                  <span aria-hidden="true">+</span>
                </button>
              </span>
            </div>

            <div className="flex items-center justify-between gap-2.5">
              <span id={bgLabelId} className="text-[12.5px] text-muted">
                {t('pricing.estimator.background')}
              </span>
              <span role="group" aria-labelledby={bgLabelId} className="inline-flex gap-1.5">
                {BACKGROUNDS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={background === key}
                    onClick={() => setBackground(key)}
                    className={pill(background === key, 'sm')}
                  >
                    {key === 'Simple' ? t('pricing.estimator.simple') : t('pricing.estimator.complex')}
                  </button>
                ))}
              </span>
            </div>
            <p className="-mt-1 text-right text-[11.5px] text-faint2">
              {t('pricing.estimator.complex')} · {t('pricing.estimator.complexNote')}
            </p>

            <div className="flex items-baseline justify-between gap-2.5 border-t border-divider pt-2.5">
              <span className="text-[12.5px] text-muted">{t('pricing.estimator.base')}</span>
              <span aria-live="polite" className="text-[15px] font-extrabold text-accent2">
                {total.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOrder(style, tier.type, characters, background)}
            className="mx-1 mb-1 mt-2 block w-[calc(100%-0.5rem)] rounded-pill bg-btn px-4 py-2.5 text-center text-sm font-bold text-white transition hover:-translate-y-0.5"
          >
            {t('pricing.estimator.orderThis')}
          </button>
        </div>
      </div>

      <div
        data-anim="up"
        className="mt-4 flex flex-col gap-1.5 rounded-xl border border-border bg-notebg px-4 py-3.5 md:px-5 md:py-4"
      >
        {notes.map((note) => (
          <p key={note} className="text-[12.5px] text-muted md:text-[13.5px]">
            <span aria-hidden="true">✦</span> {note}
          </p>
        ))}
        <a
          href={priceSheetImage}
          target="_blank"
          rel="noreferrer"
          className="mt-0.5 text-[13px] font-bold text-accent2 hover:underline"
        >
          {t('pricing.sheetLink')} ↗
        </a>
      </div>
    </section>
  );
}
