'use client';

import { useId, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';

type FaqItem = { q: string; a: string };

/**
 * Single-open accordion — opening one row closes the others, and clicking the
 * open row closes everything. The first row starts open.
 *
 * Each panel stays mounted and is hidden with the `hidden` attribute rather than
 * unmounted, so `aria-controls` always points at a real element. Nothing here may
 * set a `display` utility on the panel or `hidden` stops working.
 */
export function FaqSection() {
  const { t, ta } = useI18n();
  const items = ta<FaqItem>('faq.items');
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <section id="faq" className="border-t border-divider">
      <div className="mx-auto w-full max-w-[1120px] px-5 py-9 sm:px-8 sm:py-12 lg:px-20 lg:py-16">
        <div data-anim="up">
          <p className="text-[11.5px] font-bold uppercase tracking-[.12em] text-accent lg:text-xs">
            {t('faq.eyebrow')}
          </p>
          <h2 className="mt-2 text-[22px] font-bold tracking-[-0.01em] text-ink lg:text-[28px]">
            {t('faq.title')}
          </h2>
          <p className="mt-1 text-[13.5px] text-muted lg:text-[15px]">{t('faq.intro')}</p>
        </div>

        <div data-anim="up" className="mt-[18px] flex max-w-[760px] flex-col gap-2 lg:mt-[26px] lg:gap-2.5">
          {items.map((item, i) => {
            const isOpen = open === i;
            const buttonId = `${baseId}-faq-q-${i}`;
            const panelId = `${baseId}-faq-a-${i}`;

            return (
              <div
                key={item.q}
                className={`rounded-card border bg-card transition duration-300 ${
                  isOpen ? 'border-accent' : 'border-border hover:translate-x-1 hover:border-accent'
                }`}
              >
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center gap-2.5 px-4 py-3.5 text-left lg:gap-3 lg:px-5 lg:py-4"
                  >
                    <span className="font-mono text-[10.5px] text-faint2 lg:text-[11px]">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="flex-1 text-[13.5px] font-semibold text-ink lg:text-[15px]">{item.q}</span>
                    <span aria-hidden="true" className="text-[15px] font-bold text-accent lg:text-base">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="px-4 pb-3.5 lg:px-5 lg:pb-4"
                >
                  <p className="pl-[26px] text-[13px] leading-relaxed text-muted lg:pl-[31px] lg:text-sm">
                    {item.a}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
