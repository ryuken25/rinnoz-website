'use client';

import Image from 'next/image';
import { useI18n } from '@/i18n/useI18n';
import { avatarImage, heroImage } from '@/content/gallery';

/**
 * `data-anim="hero"` is picked up by `useReveal` for the staggered fade-up on
 * mount; `data-anim="float"`/`"moon"`/`"twinkle"` drive the idle loops. All of
 * them degrade to plain visible content when GSAP is absent or the visitor
 * prefers reduced motion.
 */
export function Hero() {
  const { t } = useI18n();

  return (
    <header
      id="top"
      className="mx-auto grid max-w-[1120px] items-center gap-12 px-5 pb-16 pt-28 sm:px-8 lg:grid-cols-[1fr_400px] lg:gap-[72px] lg:px-10 lg:pb-20 lg:pt-32"
    >
      <div data-anim="hero">
        <h1 className="mb-3.5 text-[clamp(1.85rem,5.2vw,2.625rem)] font-extrabold leading-[1.12] tracking-[-0.02em] text-ink">
          {t('hero.h1')}
        </h1>
        <p className="mb-6 max-w-[460px] text-[15px] leading-relaxed text-muted sm:text-[16.5px]">
          {t('hero.lede')}
        </p>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
          <a
            href="#order"
            className="rounded-full bg-btn px-6 py-3 text-center text-[15px] font-semibold text-white transition hover:-translate-y-0.5"
          >
            {t('hero.btnOrder')}
          </a>
          <a
            href="#pricing"
            className="rounded-full border-[1.5px] border-border bg-card px-6 py-3 text-center text-[15px] font-semibold text-ink transition hover:border-accent"
          >
            {t('hero.btnPrice')}
          </a>
        </div>
      </div>

      <div className="rz-haw relative mx-auto w-full max-w-[400px]">
        <div
          aria-hidden="true"
          className="rz-glowl pointer-events-none absolute -inset-16 blur-[22px]"
          style={{ background: 'var(--glow)' }}
        />
        <div aria-hidden="true" className="rz-circle" style={{ inset: '-30px -46px' }} />
        <span aria-hidden="true" className="rz-moonbig -top-10 -right-4 text-[46px]">
          ☾
        </span>

        {[
          { cls: 'top-3.5 right-5 text-[13px] text-accent', ch: '✦' },
          { cls: 'top-[52px] right-[52px] text-[9px] text-arcane', ch: '✧' },
          { cls: 'bottom-10 left-11 text-[10px] text-arcane', ch: '✧' },
          { cls: 'top-24 left-5 text-[10px] text-accent', ch: '✦' },
          { cls: 'bottom-24 right-6 text-[11px] text-accent', ch: '✦' },
        ].map((s, i) => (
          <span key={i} data-anim="twinkle" aria-hidden="true" className={`absolute z-[2] ${s.cls}`}>
            {s.ch}
          </span>
        ))}

        <div
          data-anim="float"
          className="relative rounded-[18px] border border-border bg-card p-2.5 shadow-[0_18px_44px_rgba(8,6,18,.42)] transition duration-500 hover:-translate-y-1 hover:-rotate-1"
        >
          <Image
            src={heroImage}
            alt={t('hero.imageAlt')}
            width={760}
            height={950}
            priority
            sizes="(max-width: 1023px) 92vw, 400px"
            className="block aspect-[4/5] w-full rounded-xl bg-chipbg object-cover"
          />
          <div className="flex items-center gap-2.5 px-1.5 pb-1 pt-3">
            <Image
              src={avatarImage}
              alt=""
              width={56}
              height={56}
              sizes="28px"
              className="h-7 w-7 rounded-full border border-border bg-chipbg object-cover"
            />
            <span className="text-[12.5px] font-semibold text-muted">{t('hero.avatarTag')}</span>
          </div>
          <span
            data-anim="moon"
            aria-hidden="true"
            className="absolute left-5 top-5 flex h-[34px] w-[34px] items-center justify-center rounded-full border border-white/15 bg-black/40 text-base text-[#EDE9FF] backdrop-blur-[6px]"
          >
            ☾
          </span>
        </div>
      </div>
    </header>
  );
}
