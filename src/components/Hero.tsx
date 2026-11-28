'use client';

import Image from 'next/image';
import { useI18n } from '@/i18n/useI18n';
import { useContent } from './cms/ContentProvider';
import { usePriceText } from './cms/usePriceText';
import { openOrder } from '@/lib/orderBus';
import { scrollToSection } from '@/lib/scrollToSection';
import { WitchScene } from './WitchScene';

/**
 * `data-anim="hero"` is picked up by `useReveal` for the staggered fade-up on
 * mount; `data-anim="float"`/`"moon"`/`"twinkle"` drive the idle loops, and
 * `data-parallax` is scrubbed by `useScrollFx`. Everything degrades to plain
 * visible content without JS, GSAP, WebGL, or with reduced motion.
 */
export function Hero() {
  const { t, ta } = useI18n();
  const price = usePriceText();
  const facts = ta<string>('hero.facts').map(price);
  const { hero, profile } = useContent();

  return (
    <header id="top" className="hero-section relative isolate overflow-hidden">
      <WitchScene />

      {/* a witch on a broom crossing the sky now and then */}
      <div aria-hidden="true" className="rz-flight top-[18%] z-0 hidden md:block" style={{ animation: 'rz-flyd 22s linear 3s infinite' }}>
        <div className="rz-rider">
          <span className="rz-trail text-[8px]">✧</span>
          <span className="rz-trail text-[12px]">✦</span>
          <svg width="84" height="30" viewBox="0 0 96 40" fill="none" aria-hidden="true">
            <path d="M38 21 C28 12 14 8 5 11 C9 17 9 25 6 31 C15 33 29 29 38 21 Z" fill="currentColor" opacity=".9" />
            <line x1="38" y1="14" x2="36" y2="28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".65" />
            <line x1="38" y1="21" x2="90" y2="17" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      <div className="relative z-[1] mx-auto grid max-w-[1180px] items-center gap-12 px-5 pb-20 pt-28 sm:px-8 sm:pt-32 lg:min-h-[calc(100svh-var(--nav-height,76px))] lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:px-10 lg:pb-24 lg:pt-28">
        <div data-anim="hero" data-parallax="-60" className="text-center lg:text-left">
          <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <span className="status-pill">
              <i aria-hidden="true" />
              {t('hero.status')}
            </span>
          </div>

          <p className="mt-6 font-display text-[19px] italic text-accent2 sm:text-[21px]">{t('hero.kicker')}</p>

          <h1 className="h-display mt-3 text-[clamp(2.9rem,9vw,5.6rem)] text-ink">
            {t('hero.h1a')}
            <span className="block italic text-accent">{t('hero.h1b')}</span>
          </h1>

          <p className="mx-auto mt-6 max-w-[34rem] text-[15.5px] leading-[1.7] text-muted sm:text-[17px] lg:mx-0">
            {t('hero.lede')}
          </p>

          <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center lg:justify-start">
            <button type="button" onClick={() => openOrder()} className="btn-spell text-[15px]">
              <span aria-hidden="true">✦</span>
              {t('hero.btnOrder')}
            </button>
            <a
              href="#pricing"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('pricing', 'smooth');
              }}
              className="btn-quiet text-[15px]"
            >
              {t('hero.btnPrice')}
            </a>
          </div>

          <ul className="mt-9 flex list-none flex-wrap justify-center gap-x-6 gap-y-2 p-0 text-[13px] text-faint lg:justify-start">
            {facts.map((fact) => (
              <li key={fact} className="flex items-center gap-2">
                <span aria-hidden="true" className="text-accent">
                  ✧
                </span>
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <div data-parallax="40" className="rz-haw relative mx-auto w-full max-w-[400px] lg:max-w-[440px]">
          <div aria-hidden="true" className="rz-glowl pointer-events-none absolute -inset-20 blur-[30px]" style={{ background: 'var(--glow)' }} />
          <span aria-hidden="true" data-anim="moon" className="rz-moonbig -right-2 -top-8 text-[54px] sm:-right-6">
            ☾
          </span>
          {[
            { cls: 'top-10 -left-3 text-[13px] text-accent', ch: '✦' },
            { cls: 'top-1/3 -right-4 text-[10px] text-arcane', ch: '✧' },
            { cls: 'bottom-16 -left-5 text-[11px] text-accent2', ch: '✦' },
            { cls: 'bottom-6 right-8 text-[9px] text-arcane', ch: '✧' },
          ].map((s, i) => (
            <span key={i} data-anim="twinkle" aria-hidden="true" className={`absolute z-[2] ${s.cls}`}>
              {s.ch}
            </span>
          ))}

          <div data-anim="float" className="hero-frame">
            <div className="hero-frame-inner">
              <Image
                src={hero.image.lg}
                alt={t('hero.imageAlt')}
                width={900}
                height={1125}
                priority
                sizes="(max-width: 1023px) 90vw, 440px"
                className="block aspect-[4/5] w-full object-cover object-[60%_50%]"
              />
            </div>
          </div>

          <div className="relative z-[2] mx-auto -mt-7 flex w-max max-w-full items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-4 shadow-shad">
            <Image src={profile.image.sm} alt="" width={64} height={64} sizes="32px" className="h-8 w-8 rounded-full object-cover" />
            <span className="text-[12.5px] font-semibold text-muted">{t('hero.avatarTag')}</span>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 lg:block">
        <div className="scroll-cue" />
      </div>
    </header>
  );
}
