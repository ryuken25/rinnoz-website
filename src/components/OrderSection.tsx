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
  const { t } = useI18n();

  return (
    <SectionShell
      id="order"
      eyebrow={t('order.eyebrow')}
      title={t('order.title')}
      intro={t('order.intro', { email: orderEmail })}
    >
      <div
        data-anim="up"
        className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-border bg-card p-7 shadow-[var(--shad)] sm:flex-row sm:items-center sm:p-8"
      >
        <div>
          <p className="text-base font-bold text-ink">{t('order.cardTitle')}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{t('order.cardBody')}</p>
        </div>
        <button
          type="button"
          onClick={() => openOrder()}
          className="shrink-0 rounded-full bg-btn px-7 py-3.5 text-[15px] font-bold text-white transition hover:-translate-y-0.5"
        >
          {t('order.openForm')}
        </button>
      </div>
    </SectionShell>
  );
}
