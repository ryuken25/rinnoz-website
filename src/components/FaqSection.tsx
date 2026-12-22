'use client';

import { useId, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { SectionHeading } from './SectionHeading';

type FaqItem = { q: string; a: string };

/**
 * Single-open accordion: opening one row closes the others, and clicking the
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
    <section id="faq" className="band band-raised sect">
      <div className="wrap grid gap-x-12 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading eyebrow={t('faq.eyebrow')} title={t('faq.title')} intro={t('faq.intro')} />
        </div>

        <div className="border-b border-border lg:col-span-7">
          {items.map((item, i) => {
            const isOpen = open === i;
            const buttonId = `${baseId}-faq-q-${i}`;
            const panelId = `${baseId}-faq-a-${i}`;

            return (
              <div key={i} className="border-t border-border">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className={`group flex min-h-[64px] w-full items-center gap-5 py-4 text-left transition-colors duration-150 hover:text-accent ${isOpen ? 'text-accent' : 'text-ink'}`}
                  >
                    <span className="flex-1 text-[1.12rem] font-semibold leading-snug lg:text-[1.22rem]">{item.q}</span>
                    <span
                      aria-hidden="true"
                      className={`relative h-4 w-4 flex-none transition-transform duration-200 before:absolute before:left-0 before:top-[7px] before:h-[2px] before:w-4 before:bg-current after:absolute after:left-[7px] after:top-0 after:h-4 after:w-[2px] after:bg-current ${isOpen ? 'rotate-45' : ''}`}
                    />
                  </button>
                </h3>

                <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!isOpen} className="panel-in pb-6 pr-9">
                  <p className="max-w-[60ch] text-[1.03rem] leading-[1.65] text-muted">{item.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
