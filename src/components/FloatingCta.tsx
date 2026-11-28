'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { openOrder } from '@/lib/orderBus';

/**
 * Mobile-only sticky CTA. Hidden from `md` up, where the navbar CTA is already
 * on screen. Sits below the modal's z-index so it never overlaps the dialog.
 */
export function FloatingCta() {
  const { t } = useI18n();
  // Only after the hero (which has its own CTA) has scrolled away.
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => openOrder()}
      style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      className={`btn-spell fixed inset-x-4 z-30 text-[15px] transition-[opacity,transform] duration-300 md:hidden ${
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
      }`}
      aria-hidden={show ? undefined : true}
      tabIndex={show ? undefined : -1}
    >
      {t('nav.cta')}
    </button>
  );
}
