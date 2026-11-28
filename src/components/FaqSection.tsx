'use client';

import { useId, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { SectionHeading } from './SectionHeading';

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
    <section id="faq" className="relative mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <div>
        <SectionHeading eyebrow={t('faq.eyebrow')} title={t('faq.title')} intro={t('faq.intro')} align="center" />

        <div data-anim="up" className="mx-auto mt-10 flex max-w-[780px] flex-col gap-2.5 lg:mt-14">
          {items.map((item, i) => {
            const isOpen = open === i;
            const buttonId = `${baseId}-faq-q-${i}`;
            const panelId = `${baseId}-faq-a-${i}`;

            return (
              <div
                key={item.q}
                className={`rounded-card border bg-card transition-colors duration-300 ${
                  isOpen ? 'border-accent shadow-[0_0_0_1px_rgba(227,183,106,.15),0_12px_30px_rgba(4,2,10,.35)]' : 'border-border hover:border-accent'
                }`}
              >
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3.5 text-left lg:px-6 lg:py-4"
                  >
                    <span aria-hidden="true" className="text-[12px] text-accent">✦</span>
                    <span className="flex-1 font-display text-[18px] font-semibold leading-snug text-ink lg:text-[20px]">{item.q}</span>
                    <span aria-hidden="true" className={`text-[18px] leading-none text-accent transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`}>
                      +
                    </span>
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="px-4 pb-4 lg:px-6 lg:pb-5"
                >
                  <p className="pl-[24px] text-[14px] leading-[1.7] text-muted lg:pl-[26px] lg:text-[15px]">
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
