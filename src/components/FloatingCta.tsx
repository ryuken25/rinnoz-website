'use client';

import { useI18n } from '@/i18n/useI18n';
import { openOrder } from '@/lib/orderBus';

/**
 * Mobile-only sticky CTA. Hidden from `md` up, where the navbar CTA is already
 * on screen. Sits below the modal's z-index so it never overlaps the dialog.
 */
export function FloatingCta() {
  const { t } = useI18n();

  return (
    <button
      type="button"
      onClick={() => openOrder()}
      className="fixed inset-x-4 bottom-4 z-30 rounded-full bg-btn px-6 py-3.5 text-[15px] font-bold text-white shadow-[0_10px_30px_rgba(122,104,222,.45)] md:hidden"
    >
      {t('nav.cta')}
    </button>
  );
}
