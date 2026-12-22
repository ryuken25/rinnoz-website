'use client';

import { useI18n } from '@/i18n/useI18n';
import { orderEmail } from '@/content/socials';
import { openOrder } from '@/lib/orderBus';
import { SectionHeading } from './SectionHeading';
import { Cauldron } from './Witchery';

/**
 * The `#order` anchor target. It does not hold the form, `OrderModal` does,
 * so that every CTA on the page opens the same single instance rather than
 * duplicating form state inline.
 */
export function OrderSection() {
  const { t, ta } = useI18n();
  const fields = ta<string>('order.fields');

  return (
    <section id="order" className="band band-flip sect">
      <div className="wrap grid gap-x-12 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SectionHeading title={t('order.title')} intro={t('order.intro', { email: orderEmail })} />
          <button type="button" onClick={() => openOrder()} className="btn-spell mt-9 w-full text-[1.1rem] sm:w-auto sm:px-9 sm:py-5">
            {t('order.openForm')}
          </button>
          <Cauldron className="mx-auto mt-10 w-[210px] lg:mx-0 lg:ml-[14%] lg:w-[270px]" />
        </div>

        <div className="lg:col-span-6 lg:pt-3">
          <h3 className="font-display text-[2rem] font-semibold leading-none text-ink">{t('order.cardTitle')}</h3>
          <ul className="mt-5 list-none border-b border-border p-0">
            {fields.map((f, i) => (
              <li key={i} className="border-t border-border py-3.5 text-[1.03rem] leading-snug text-ink">
                {f}
              </li>
            ))}
          </ul>
          <p className="mt-5 max-w-[60ch] text-[.95rem] leading-[1.6] text-muted">{t('order.cardBody')}</p>
        </div>
      </div>
    </section>
  );
}
