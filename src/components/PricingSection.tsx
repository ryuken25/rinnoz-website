'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { priceSheetImage } from '@/content/gallery';
import {
  MAX_CHARACTERS,
  MIN_CHARACTERS,
  STYLE_KEYS,
  estimate,
  type BackgroundKey,
  type CropKey,
  type StyleKey,
} from '@/content/pricing';
import { useI18n } from '@/i18n/useI18n';
import { idrLabel, ratesFrom, usdLabel } from '@/lib/cms/content';
import { SectionHeading } from './SectionHeading';
import { Cat, PotionDrips } from './Witchery';
import { useContent } from './cms/ContentProvider';
import { Slideshow } from './cms/Slideshow';
import { usePriceText } from './cms/usePriceText';

/** Paired to `pricing[style]` **by index** — see the note in `content/pricing.ts`. */
type TierCopy = { name: string; desc: string };

const BACKGROUNDS: readonly BackgroundKey[] = ['Simple', 'Complex'] as const;

/** Dictionary keys are lower-case (`pricing.tabs.chibi`); the data keys are not. */
const dictKey = (style: StyleKey) => style.toLowerCase();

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

  const { pricing } = useContent();
  const rates = useMemo(() => ratesFrom(pricing), [pricing]);
  const tiers = pricing[style];
  const tier = tiers[Math.min(tierIndex, tiers.length - 1)];
  const tierCopy = ta<TierCopy>(`pricing.tiers.${dictKey(style)}`);
  const activeCopy = tierCopy[Math.min(tierIndex, tiers.length - 1)];
  const price = usePriceText();
  const notes = ta<string>('pricing.notes').map(price);
  const total = estimate(style, tier.type, characters, background, rates);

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
    <section id="pricing" className="band band-lilac sect z-[1]">
      <div className="wrap">
        <SectionHeading title={t('pricing.title')} intro={t('pricing.intro')} />

        <div className="mt-10 grid gap-x-12 gap-y-10 lg:mt-14 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <div role="tablist" aria-label={t('pricing.title')} className="flex items-end gap-8 border-b-2 border-ink">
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
                    className={`relative pb-3 font-display text-[clamp(2.1rem,4vw,3rem)] font-semibold leading-none transition-colors duration-150 after:absolute after:inset-x-0 after:-bottom-[2px] after:h-[7px] after:origin-left after:bg-ink after:transition-transform after:duration-300 ${
                      active ? 'text-ink after:scale-x-100' : 'text-faint after:scale-x-0 hover:text-ink'
                    }`}
                  >
                    {t(`pricing.tabs.${dictKey(key)}`)}
                  </button>
                );
              })}
              <span className="ml-auto hidden pb-3.5 text-[.95rem] text-muted sm:block">{t('pricing.hint')}</span>
            </div>

            <div id={panelId} role="tabpanel" aria-labelledby={`${baseId}-tab-${dictKey(style)}`}>
              {tiers.map((row, i) => {
                const selected = i === tierIndex;
                const rowCopy = tierCopy[i];
                return (
                  <button
                    key={row.type}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTierIndex(i)}
                    className={`flex w-full items-center justify-between gap-4 px-4 py-5 text-left transition-colors duration-200 lg:py-6 ${
                      selected ? 'row-on' : 'border-b border-border hover:bg-chipbg'
                    }`}
                  >
                    <span>
                      <span className="block font-display text-[clamp(2rem,3.6vw,2.9rem)] font-semibold leading-[.95] text-ink">{rowCopy?.name ?? row.type}</span>
                      <span className="mt-1.5 block text-[1rem] leading-snug text-muted">{row.desc?.trim() || rowCopy?.desc || ''}</span>
                    </span>
                    <span className="flex-none text-right">
                      <span className="block font-display text-[clamp(2rem,3.6vw,2.9rem)] font-semibold leading-[.95] text-ink">{usdLabel(row.usd)}</span>
                      <span className="mt-1.5 block text-[1rem] leading-snug text-muted">{idrLabel(row.idrK)}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-10 hidden lg:block">
              <Notes notes={notes} sheetLabel={t('pricing.sheetLink')} />
            </div>
          </div>

          <div className="relative mt-16 sm:mt-10 lg:col-span-5 lg:mt-0">
            <Cat className="absolute bottom-[calc(100%-44px)] right-6 z-[1] w-[112px] lg:w-[136px]" />
            <div className="paper overflow-hidden rounded-card bg-card">
              {/* keyed so a new tier replays the short fade-in */}
              <div key={`${style}-${tierIndex}`} className="preview-in">
                <Slideshow
                  images={tier.images}
                  alt={activeCopy?.name ?? tier.type}
                  sizes="(min-width: 1024px) 480px, 92vw"
                  className="aspect-square w-full"
                  prevLabel={t('common.prev')}
                  nextLabel={t('common.next')}
                pauseLabel={t('common.pause')}
                playLabel={t('common.play')}
                />
              </div>

              <div className="p-5 sm:p-7">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[1.3rem] font-bold leading-tight text-ink">
                    {t(`pricing.tabs.${dictKey(style)}`)} {activeCopy?.name ?? tier.type}
                  </span>
                  <span className="flex-none text-[.97rem] text-muted">
                    {usdLabel(tier.usd)} / {t('pricing.estimator.perChar')}
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border py-3.5">
                  <span id={charsLabelId} className="text-[1rem] text-ink">
                    {charsLabel}
                  </span>
                  <span role="group" aria-labelledby={charsLabelId} className="inline-flex items-center gap-3">
                    <button type="button" aria-label={`− ${charsLabel}`} disabled={characters <= MIN_CHARACTERS} onClick={() => clampCharacters(characters - 1)} className="stepper">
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
                      className="min-w-[1.4ch] text-center text-[1.2rem] font-bold text-ink"
                    >
                      {characters}
                    </span>
                    <button type="button" aria-label={`+ ${charsLabel}`} disabled={characters >= MAX_CHARACTERS} onClick={() => clampCharacters(characters + 1)} className="stepper">
                      <span aria-hidden="true">+</span>
                    </button>
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3.5">
                  <span id={bgLabelId} className="text-[1rem] text-ink">
                    {t('pricing.estimator.background')}
                  </span>
                  <span role="group" aria-labelledby={bgLabelId} className="inline-flex gap-2">
                    {BACKGROUNDS.map((key) => (
                      <button key={key} type="button" aria-pressed={background === key} onClick={() => setBackground(key)} className="choice">
                        {key === 'Simple' ? t('pricing.estimator.simple') : t('pricing.estimator.complex')}
                      </button>
                    ))}
                  </span>
                  <p className="w-full text-[.95rem] leading-snug text-muted">
                    {background === 'Complex'
                      ? price(t('pricing.estimator.complexHint'))
                      : `${t('pricing.estimator.complex')}, ${price(t('pricing.estimator.complexNote'))}`}
                  </p>
                </div>

                <div className="border-t-2 border-ink pt-4">
                  <span className="block text-[.97rem] text-muted">{t('pricing.estimator.base')}</span>
                  <span aria-live="polite" className="mt-1 block text-[1.75rem] font-bold leading-tight tracking-[-.01em] text-ink">
                    {total.label}
                  </span>
                </div>

                <button type="button" onClick={() => onOrder(style, tier.type, characters, background)} className="btn-spell mt-6 w-full text-[1.05rem]">
                  {t('pricing.estimator.orderThis')}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:hidden">
            <Notes notes={notes} sheetLabel={t('pricing.sheetLink')} />
          </div>
        </div>
      </div>
      <PotionDrips />
    </section>
  );
}

function Notes({ notes, sheetLabel }: { notes: string[]; sheetLabel: string }) {
  return (
    <div className="max-w-[62ch] text-[1rem] leading-[1.6] text-muted">
      {notes.map((note, i) => (
        <p key={i} className="mt-3 first:mt-0">
          {note}
        </p>
      ))}
      <a href={priceSheetImage} target="_blank" rel="noreferrer" className="link mt-5 inline-flex min-h-[44px] items-center font-semibold text-ink">
        {sheetLabel} ↗
      </a>
    </div>
  );
}
