'use client';

import { useI18n } from '@/i18n/useI18n';

/**
 * One of the two rule boards. The ✓ / ✕ glyph is decoration — the list item
 * already sits under a heading that says which board it is — so it is hidden
 * from assistive tech.
 */
function RuleBoard({ title, items, tone }: { title: string; items: string[]; tone: 'accepted' | 'rejected' }) {
  const accepted = tone === 'accepted';

  return (
    <div className="rounded-card border border-border bg-card p-5 lg:px-6 lg:py-[22px]">
      <h3 className={`text-sm font-bold lg:text-[15px] ${accepted ? 'text-accent2' : 'text-faint'}`}>{title}</h3>
      <ul className="mt-2.5 flex list-none flex-col gap-2 p-0 lg:mt-3 lg:gap-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-[13.5px] text-muted lg:text-sm">
            <span aria-hidden="true" className={`font-bold ${accepted ? 'text-accent' : 'text-faint2'}`}>
              {accepted ? '✓' : '✕'}
            </span>
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TermsSection() {
  const { t, ta } = useI18n();
  const accepted = ta<string>('terms.accepted');
  const rejected = ta<string>('terms.rejected');
  const blocks = ta<{ title: string; body: string }>('terms.blocks');

  return (
    <section id="terms" className="border-t border-divider">
      <div className="mx-auto w-full max-w-[1120px] px-5 py-9 sm:px-8 sm:py-12 lg:px-20 lg:py-16">
        <div data-anim="up">
          <p className="text-[11.5px] font-bold uppercase tracking-[.12em] text-accent lg:text-xs">
            {t('terms.eyebrow')}
          </p>
          <h2 className="mt-2 text-[22px] font-bold tracking-[-0.01em] text-ink lg:text-[28px]">
            {t('terms.title')}
          </h2>
          <p className="mt-1 text-[13.5px] text-muted lg:text-[15px]">{t('terms.intro')}</p>
        </div>

        <div data-anim="stagger" className="mt-[18px] grid gap-3.5 md:grid-cols-2 md:gap-5 lg:mt-[26px]">
          <RuleBoard title={t('terms.acceptedTitle')} items={accepted} tone="accepted" />
          <RuleBoard title={t('terms.rejectedTitle')} items={rejected} tone="rejected" />
        </div>

        <div data-anim="stagger" className="mt-[22px] grid gap-[18px] md:grid-cols-2 md:gap-x-8 md:gap-y-6 lg:mt-7">
          {blocks.map((block) => (
            <div key={block.title}>
              <h3 className="text-sm font-bold text-ink lg:text-[15px]">{block.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted lg:text-sm">{block.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
