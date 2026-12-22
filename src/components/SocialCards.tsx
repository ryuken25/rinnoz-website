'use client';

import Image from 'next/image';
import { useContent } from './cms/ContentProvider';
import { instagramUrl } from '@/content/socials';
import { useI18n } from '@/i18n/useI18n';
import { openOrder } from '@/lib/orderBus';
import { BrandIcon } from './BrandIcon';
import { Roses } from './Witchery';

/**
 * "About me (social media included)" from the Carrd: the artist under a small
 * crescent on the left, every official account as a plain list on the right.
 * Links without an icon get their first letter instead of a substitute logo.
 */
export function SocialCards() {
  const { t } = useI18n();
  const { profile, socials } = useContent();

  return (
    <section id="socials" className="band sect">
      <div className="wrap grid gap-x-12 gap-y-14 lg:grid-cols-12">
        <div data-anim="up" className="lg:col-span-5">
          <div className="moon w-[min(58vw,250px)]">
            <div className="moon-disc" />
            <div className="moon-art">
              <Image src={profile.image.lg} alt={t('socials.avatarAlt')} width={411} height={411} sizes="250px" />
            </div>
            <Roses className="absolute -bottom-[7%] left-[70%] w-[64%] max-w-none" />
          </div>
          <h2 className="h-display mt-8 text-[clamp(2.7rem,5vw,4.2rem)] text-ink">{t('socials.title')}</h2>
          <p className="mt-5 max-w-[42ch] text-[1.05rem] leading-[1.62] text-muted">{t('socials.intro')}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap [&>*]:whitespace-nowrap">
            <button type="button" onClick={() => openOrder()} className="btn-spell">
              {t('socials.ctaOrder')}
            </button>
            <a href={instagramUrl} target="_blank" rel="noreferrer" className="btn-quiet">
              <BrandIcon name="instagram" size={17} />
              {t('socials.ctaDm')}
            </a>
          </div>
        </div>

        <ul className="grid list-none content-start gap-x-10 p-0 sm:grid-cols-2 lg:col-span-7">
          {socials.map((social) => (
            <li key={social.id} className="border-t border-border">
              <a
                href={social.href}
                target="_blank"
                rel="noreferrer"
                className="group flex min-h-[84px] items-center gap-4 py-4 text-ink transition-colors duration-150 hover:text-accent"
              >
                <span className="grid w-9 flex-none place-items-center">
                  {social.icon ? (
                    // Fiverr's official mark is a wordmark, so it needs more width to stay readable.
                    <BrandIcon name={social.icon} size={social.icon === 'fiverr' ? 36 : 24} />
                  ) : (
                    <span aria-hidden="true" className="font-display text-[1.6rem] font-semibold leading-none">
                      {social.label.charAt(0)}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[1.1rem] font-semibold leading-tight">{social.label}</span>
                  <span className="mt-0.5 block truncate text-[.95rem] text-muted">{social.handle}</span>
                </span>
                <span aria-hidden="true" className="text-[1.1rem] text-faint transition duration-200 group-hover:translate-x-1 group-hover:text-accent">
                  →
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
