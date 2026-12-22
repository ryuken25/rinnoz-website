'use client';

import { heroImage, heroImageSquare } from '@/content/gallery';
import Image from 'next/image';
import { useI18n } from '@/i18n/useI18n';
import { useContent } from './cms/ContentProvider';
import { BroomOrbit, SpellCircle } from './Witchery';
import { usePriceText } from './cms/usePriceText';
import { openOrder } from '@/lib/orderBus';
import { scrollToSection } from '@/lib/scrollToSection';

/**
 * The hero artwork eclipses a flat moon and leaves a crescent, the ☾ of the
 * RinnOZ wordmark at full size. Entrance motion is plain CSS (`.moon-pass`,
 * `.rise`), so it starts with the first paint instead of waiting for
 * hydration; `data-moon` is scrubbed by `useScrollFx`, and switching the theme
 * plays a short eclipse (`.moon-blink`). Each lives on its own node, so no two
 * animations share a transform.
 */
export function Hero() {
  const { t, ta, locale } = useI18n();
  const price = usePriceText();
  const facts = ta<string>('hero.facts').map(price);
  const { hero, profile } = useContent();

  return (
    <header id="top" className="band overflow-hidden pt-[var(--nav-height,68px)]">
      <div className="wrap relative grid gap-y-8 pb-10 pt-6 lg:min-h-[min(calc(100svh-var(--nav-height,68px)),860px)] lg:grid-cols-12 lg:grid-rows-[1fr_auto] lg:gap-y-8 lg:pb-9 lg:pt-6">
        {/* Phones: greeting, status and both buttons first, then the artwork, all on the first screen. */}
        <div className="relative z-[1] contents lg:col-span-6 lg:row-start-1 lg:block lg:self-center">
          <div className="order-1">
            <div className="rise flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-[1rem] text-muted lg:text-[1.05rem]">
              <p className="font-medium">{t('hero.kicker')}</p>
              <p className="status lg:hidden">
                <i aria-hidden="true" />
                {t('hero.status')}
              </p>
            </div>

            <h1
              className={`h-display mt-4 text-ink ${
                // Japanese is set in full-width glyphs, so the same line needs a smaller size.
                locale === 'jp'
                  ? '!leading-[1.12] text-[clamp(2.2rem,9.4vw,3.6rem)] lg:text-[clamp(2.6rem,4.1vw,4rem)]'
                  : 'text-[clamp(3.9rem,17.5vw,6.5rem)] lg:text-[clamp(4.6rem,min(8.1vw,13svh),8rem)]'
              }`}
            >
              <span className="rise block" style={{ '--i': 1 } as React.CSSProperties}>
                {t('hero.h1a')}
              </span>
              <span className="rise mt-1 block text-accent" style={{ '--i': 2 } as React.CSSProperties}>
                {t('hero.h1b')}
              </span>
            </h1>
          </div>

          <p
            className="rise order-4 max-w-[44ch] text-[1.06rem] leading-[1.62] text-muted lg:mt-7 lg:text-[1.14rem]"
            style={{ '--i': 3 } as React.CSSProperties}
          >
            {t('hero.lede')}
          </p>

          <div className="rise order-2 -mt-2 flex gap-3 lg:mt-8" style={{ '--i': 4 } as React.CSSProperties}>
            <button
              type="button"
              onClick={() => openOrder()}
              className="btn-spell flex-1 whitespace-nowrap !px-3 text-[.97rem] sm:text-[1rem] sm:flex-none sm:!px-7"
            >
              {t('hero.btnOrder')}
            </button>
            <a
              href="#pricing"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('pricing', 'smooth');
              }}
              className="btn-quiet flex-1 whitespace-nowrap !px-3 text-[.97rem] sm:text-[1rem] sm:flex-none sm:!px-7"
            >
              {t('hero.btnPrice')}
            </a>
          </div>
        </div>

        <div className="relative order-3 lg:order-none lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:self-center">
          <div className="moon moon-hero mx-auto w-[min(78vw,460px)] lg:mx-0 lg:w-[min(46.5vw,72svh,700px)]">
            <SpellCircle />
            <BroomOrbit />
            <div data-moon className="absolute inset-0">
              <div className="moon-disc" />
            </div>
            <div className="moon-pass">
              <div className="moon-blink">
                <div className="moon-art">
                  {/* Not `priority`: its preload ignores the phone source and would fetch both files. */}
                  <picture>
                    {hero.image.lg === heroImage ? <source media="(max-width: 767px)" srcSet={heroImageSquare} /> : null}
                    <Image
                      src={hero.image.lg}
                      alt={t('hero.imageAlt')}
                      width={1080}
                      height={1080}
                      loading="eager"
                      fetchPriority="high"
                      sizes="(max-width: 1023px) 86vw, 720px"
                      className="object-[100%_50%]"
                    />
                  </picture>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-[1] order-5 flex flex-col gap-x-10 gap-y-3 border-t border-border pt-5 text-[.95rem] text-muted sm:flex-row sm:flex-wrap sm:items-center lg:col-span-12 lg:row-start-2">
          <p className="status max-lg:hidden">
            <i aria-hidden="true" />
            {t('hero.status')}
          </p>
          {facts.map((fact) => (
            <p key={fact}>{fact}</p>
          ))}
          <p className="flex items-center gap-2.5 sm:ml-auto">
            <Image src={profile.image.sm} alt="" width={64} height={64} sizes="28px" className="h-7 w-7 rounded-full object-cover" />
            {t('hero.avatarTag')}
          </p>
        </div>
      </div>
    </header>
  );
}
