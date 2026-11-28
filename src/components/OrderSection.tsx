'use client';

import { useI18n } from '@/i18n/useI18n';
import { orderEmail } from '@/content/socials';
import { openOrder } from '@/lib/orderBus';
import { SectionShell } from './SectionShell';

/**
 * The `#order` anchor target. It does not hold the form — `OrderModal` does —
 * so that every CTA on the page opens the same single instance rather than
 * duplicating form state inline.
 */
export function OrderSection() {
  const { t, ta } = useI18n();
  const fields = ta<string>('order.fields');

  return (
    <SectionShell
      id="order"
      eyebrow={t('order.eyebrow')}
      title={t('order.title')}
      intro={t('order.intro', { email: orderEmail })}
      align="center"
    >
      <div
        data-anim="up"
        className="grimoire mx-auto max-w-[860px] px-6 py-8 sm:px-10 sm:py-10"
      >
        <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="font-display text-[26px] font-semibold leading-tight text-ink">{t('order.cardTitle')}</p>
            <ul className="mt-4 grid list-none gap-2 p-0 text-[14px] text-muted sm:grid-cols-2">
              {fields.map((f) => (
                <li key={f} className="flex gap-2">
                  <span aria-hidden="true" className="text-accent">✧</span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <button type="button" onClick={() => openOrder()} className="btn-spell shrink-0 text-[15px]">
            <span aria-hidden="true">✦</span>
            {t('order.openForm')}
          </button>
        </div>
        <p className="mt-7 border-t border-divider pt-5 text-[13px] leading-relaxed text-faint">{t('order.cardBody')}</p>
      </div>
    </SectionShell>
  );
}
