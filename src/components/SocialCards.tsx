'use client';

import Image from 'next/image';
import { socials } from '@/content/socials';
import { useContent } from './cms/ContentProvider';
import { instagramUrl } from '@/content/socials';
import { useI18n } from '@/i18n/useI18n';
import { openOrder } from '@/lib/orderBus';
import { BrandIcon } from './BrandIcon';

/**
 * "About me (social media included)" from the Carrd, laid out as a calling card
 * on the left and a wall of official links on the right. Brands without a
 * simple-icons entry (VGen, Carrd, SociaBuzz) get a letter monogram instead of
 * a substitute logo.
 */
export function SocialCards() {
  const { t } = useI18n();
  const { profile } = useContent();

  return (
    <section id="socials" className="relative mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-8">
        {/* calling card */}
        <div data-anim="up" className="grimoire relative overflow-hidden px-6 pb-8 pt-10 text-center sm:px-9">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full blur-[40px]" style={{ background: 'var(--glow)' }} />
          <span aria-hidden="true" className="absolute left-5 top-4 font-display text-[22px] text-accent">☾</span>
          <span aria-hidden="true" className="absolute right-5 top-4 font-display text-[22px] text-accent">☽</span>

          <div className="relative mx-auto w-40">
            <div className="hero-frame">
              <div className="hero-frame-inner">
                <Image src={profile.image.lg} alt={t('socials.avatarAlt')} width={240} height={240} sizes="160px" className="block aspect-square w-full object-cover" />
              </div>
            </div>
          </div>

          <p className="ornament relative mt-7">{t('socials.eyebrow')}</p>
          <h2 className="h-display relative mt-2 text-[44px] text-ink">RinnOZ</h2>
          <p className="relative mt-1 font-display text-[18px] italic text-accent2">{t('socials.title')}</p>
          <p className="relative mx-auto mt-4 max-w-[30ch] text-[14.5px] leading-[1.7] text-muted">{t('socials.intro')}</p>

          <div className="relative mt-5 flex justify-center">
            <span className="status-pill">
              <i aria-hidden="true" />
              {t('hero.status')}
            </span>
          </div>

          <div className="relative mx-auto mt-7 flex max-w-[300px] flex-col gap-2.5">
            <button type="button" onClick={() => openOrder()} className="btn-spell text-[14px]">
              <span aria-hidden="true">✦</span>
              {t('socials.ctaOrder')}
            </button>
            <a href={instagramUrl} target="_blank" rel="noreferrer" className="btn-quiet text-[14px]">
              <BrandIcon name="instagram" size={15} />
              {t('socials.ctaDm')}
            </a>
          </div>
        </div>

        {/* link wall */}
        <ul data-anim="stagger" className="grid list-none grid-cols-1 gap-2.5 p-0 min-[420px]:grid-cols-2 xl:grid-cols-2">
          {socials.map((social) => (
            <li key={social.label}>
              <a
                href={social.href}
                target="_blank"
                rel="noreferrer"
                className="group flex h-full min-h-[76px] items-center gap-4 rounded-[16px] border border-border bg-card px-4 py-3.5 transition duration-300 hover:-translate-y-0.5 hover:border-accent hover:shadow-[0_14px_30px_rgba(4,2,10,.35)]"
              >
                <span className="grid h-11 w-11 flex-none place-items-center rounded-full border border-border bg-chipbg text-accent transition-colors duration-300 group-hover:border-accent group-hover:text-accent2">
                  {social.icon ? (
                    // Fiverr's official mark is a wordmark, so it needs more width to stay readable.
                    <BrandIcon name={social.icon} size={social.icon === 'fiverr' ? 28 : 20} />
                  ) : (
                    <span aria-hidden="true" className="font-display text-[19px] font-semibold">
                      {social.label.charAt(0)}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[19px] font-semibold leading-tight text-ink">{social.label}</span>
                  <span className="block truncate text-[12.5px] text-faint">{social.handle}</span>
                </span>
                <span aria-hidden="true" className="text-faint2 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
