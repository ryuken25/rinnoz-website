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
    // Sections that carry their own order button; two at once would compete.
    const busy = new Set<Element>();
    const update = () => setShow(window.scrollY > window.innerHeight * 0.8 && busy.size === 0);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? busy.add(e.target) : busy.delete(e.target)));
      update();
    });
    document.querySelectorAll('#pricing, #order, #socials, footer').forEach((el) => io.observe(el));
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', update);
    };
  }, []);

  // The navbar button steps aside on phones while this one is up (.nav-cta in globals.css).
  useEffect(() => {
    document.documentElement.toggleAttribute('data-floating-cta', show);
  }, [show]);

  return (
    <button
      type="button"
      onClick={() => openOrder()}
      style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      className={`btn-spell fixed inset-x-4 z-30 text-[1.05rem] shadow-shad transition-[opacity,transform] duration-300 md:hidden ${
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
      }`}
      aria-hidden={show ? undefined : true}
      tabIndex={show ? undefined : -1}
    >
      {t('nav.cta')}
    </button>
  );
}
