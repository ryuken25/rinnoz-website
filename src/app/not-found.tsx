'use client';

import { useI18n } from '@/i18n/useI18n';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <main className="band grid min-h-[100svh] place-items-center">
      <div className="wrap max-w-[640px] text-center">
        <div className="moon mx-auto w-[150px]" aria-hidden="true">
          <div className="moon-disc" />
          <div className="moon-pass">
            <div className="moon-art bg-soft" />
          </div>
        </div>
        <h1 className="h-display mt-8 text-[clamp(2.6rem,9vw,4.4rem)] text-ink">{t('common.notFound')}</h1>
        <p className="mt-4 text-[1.06rem] text-muted">{t('common.notFoundBody')}</p>
        <a href="/" className="btn-spell mt-8">
          {t('common.backHome')}
        </a>
      </div>
    </main>
  );
}
