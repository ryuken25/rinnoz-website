'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { orderEmail } from '@/content/socials';
import {
  MAX_CHARACTERS,
  MIN_CHARACTERS,
  STYLE_KEYS,
  estimate,
  type BackgroundKey,
  type StyleKey,
} from '@/content/pricing';
import { idrLabel, ratesFrom, usdLabel } from '@/lib/cms/types';
import { useContent } from './cms/ContentProvider';
import { Slideshow } from './cms/Slideshow';
import { usePriceText } from './cms/usePriceText';
import { onOpenOrder, type OrderPrefill } from '@/lib/orderBus';
import { BrandIcon, type BrandIconName } from './BrandIcon';
import type {
  OrderApiResponse,
  OrderCrop,
  OrderRequestPayload,
  PaymentMethod,
  PreferredContact,
} from '@/types/order';

const CONTACT_METHODS: readonly { value: PreferredContact; icon?: BrandIconName }[] = [
  { value: 'Email' },
  { value: 'Instagram', icon: 'instagram' },
  { value: 'Discord', icon: 'discord' },
  { value: 'X', icon: 'x' },
];

const PAYMENTS: readonly { value: PaymentMethod; icon?: BrandIconName }[] = [
  { value: 'Mandiri' },
  { value: 'DANA' },
  { value: 'PayPal', icon: 'paypal' },
];

/** Mirrors the server's own guard so an obviously bad address never leaves the browser. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Phase = 'idle' | 'sending' | 'sent' | 'stored' | 'failed';

type FormState = {
  name: string;
  contactLink: string;
  email: string;
  preferredContact: PreferredContact;
  commissionStyle: StyleKey;
  type: OrderCrop;
  characterCount: number;
  background: BackgroundKey;
  paymentMethod: PaymentMethod;
  characterDescription: string;
  references: string;
  tos: boolean;
  /** Honeypot. Rendered hidden; a filled value means a bot. */
  website: string;
};

const INITIAL: FormState = {
  name: '',
  contactLink: '',
  email: '',
  preferredContact: 'Instagram',
  commissionStyle: 'Chibi',
  type: 'Headshot',
  characterCount: 1,
  background: 'Simple',
  paymentMethod: 'Mandiri',
  characterDescription: '',
  references: '',
  tos: false,
  website: '',
};

function pillClass(active: boolean) {
  return [
    'inline-flex items-center gap-1.5 rounded-full border-[1.5px] px-4 py-2 text-[13.5px] font-semibold transition',
    active
      ? 'border-accent bg-soft text-accent2'
      : 'border-border bg-inputbg text-muted hover:border-accent',
  ].join(' ');
}

const inputClass =
  'w-full rounded-[10px] border-[1.5px] border-border bg-inputbg px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-faint2 focus:border-accent';

export function OrderModal() {
  const { t, ta, locale } = useI18n();
  const { pricing } = useContent();
  const rates = useMemo(() => ratesFrom(pricing), [pricing]);
  const price = usePriceText();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(INITIAL);
  const [phase, setPhase] = useState<Phase>('idle');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [publicId, setPublicId] = useState<string | null>(null);
  const [mailtoUrl, setMailtoUrl] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const crops = useMemo(
    () => pricing[form.commissionStyle].map((tier) => tier.type),
    [pricing, form.commissionStyle],
  );

  const est = useMemo(
    () => estimate(form.commissionStyle, form.type, form.characterCount, form.background, rates),
    [rates, form.commissionStyle, form.type, form.characterCount, form.background],
  );

  // The tier the visitor is configuring, with its sample images for the
  // slideshow beside the form. Names come from the same dictionary as the
  // pricing card so both read the same.
  const tierIndex = Math.max(0, pricing[form.commissionStyle].findIndex((tier) => tier.type === form.type));
  const tier = pricing[form.commissionStyle][tierIndex];
  const tierName = ta<{ name: string }>(`pricing.tiers.${form.commissionStyle.toLowerCase()}`)[tierIndex]?.name ?? form.type;

  const update = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setPhase('idle');
    setBanner(null);
  }, []);

  // Opened by the order bus (CTAs, pricing card, lightbox) or a `#order` hash.
  useEffect(() => {
    const applyPrefill = (prefill: OrderPrefill) => {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      setForm((prev) => {
        const style = (prefill.commissionStyle as StyleKey) ?? prev.commissionStyle;
        const valid = pricing[style].map((tier) => tier.type);
        const crop = prefill.type && valid.includes(prefill.type) ? prefill.type : valid[0];
        return {
          ...prev,
          commissionStyle: style,
          type: crop,
          characterCount: prefill.characterCount ?? prev.characterCount,
          background: (prefill.background as BackgroundKey) ?? prev.background,
        };
      });
      setOpen(true);
    };

    const unsubscribe = onOpenOrder(applyPrefill);

    const onHash = () => {
      if (window.location.hash === '#order') applyPrefill({});
    };
    window.addEventListener('hashchange', onHash);

    return () => {
      unsubscribe();
      window.removeEventListener('hashchange', onHash);
    };
  }, [pricing]);

  // Escape to dismiss, focus into the dialog, and a scroll lock that restores
  // whatever `overflow` the body already had rather than blanking it.
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      restoreFocusRef.current?.focus();
    };
  }, [open, close]);

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = t('order.errors.name');
    if (!form.contactLink.trim()) errors.contactLink = t('order.errors.contactValue');
    if (form.preferredContact === 'Email' && !EMAIL_RE.test(form.contactLink.trim())) {
      errors.contactLink = t('order.errors.contactValueEmail');
    }
    if (!form.characterDescription.trim()) {
      errors.characterDescription = t('order.errors.description');
    }
    if (!form.tos) errors.tos = t('order.errors.generic');
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (phase === 'sending') return;
    setBanner(null);
    if (!validate()) return;

    const payload: OrderRequestPayload = {
      name: form.name.trim(),
      contactLink: form.contactLink.trim(),
      preferredContact: form.preferredContact,
      paymentMethod: form.paymentMethod,
      commissionStyle: form.commissionStyle,
      type: form.type,
      background: form.background,
      characterDescription: form.characterDescription.trim(),
      characterCount: form.characterCount,
      references: form.references.trim() || undefined,
      tos: true,
      language: locale === 'jp' ? 'jp' : locale,
      source: window.location.href,
      website: form.website,
      ...(form.preferredContact === 'Email' ? { email: form.contactLink.trim() } : {}),
    };

    setPhase('sending');
    try {
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as OrderApiResponse;

      // The server answers with an honest status; never infer success from
      // `res.ok` alone — 202 means stored but not emailed.
      if (data.ok) {
        setPublicId(data.order?.publicId ?? null);
        setMailtoUrl(data.fallback?.mailtoUrl ?? null);
        setPhase(data.status === 'sent' ? 'sent' : 'stored');
        return;
      }

      if (data.status === 'invalid') {
        const next: Record<string, string> = {};
        data.errors.forEach((err) => {
          next[err.field] = err.message;
        });
        setFieldErrors(next);
        setPhase('idle');
        setBanner(data.message || t('order.errors.generic'));
        return;
      }

      if (data.status === 'no_email_provider' || data.status === 'email_failed') {
        setMailtoUrl(data.fallback?.mailtoUrl ?? null);
      }
      setPhase('failed');
      setBanner(
        data.status === 'rate_limited' ? t('order.errors.rateLimited') : data.message || null,
      );
    } catch {
      setPhase('failed');
      setBanner(null);
    }
  }

  if (!open) return null;

  const sending = phase === 'sending';
  const done = phase === 'sent' || phase === 'stored';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/75 px-4 py-8 backdrop-blur-sm sm:py-10"
      onClick={close}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={`w-full rounded-[18px] border border-border bg-card p-6 shadow-[0_30px_70px_rgba(0,0,0,.5)] sm:p-8 ${done ? 'max-w-[640px]' : 'max-w-[640px] lg:max-w-[1040px]'}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-[19px] font-extrabold text-ink">
              {t('order.modal.title')}
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              {t('order.modal.sentTo', { email: orderEmail })}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label={t('common.close')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-chipbg text-sm text-muted transition hover:text-ink"
          >
            ✕
          </button>
        </div>

        {done ? (
          <div className="flex flex-col gap-3 py-2">
            <p className="text-base font-bold text-ink">{t('order.modal.sent')}</p>
            <p className="text-sm leading-relaxed text-muted">{t('order.modal.sentBody')}</p>
            {publicId ? (
              <p className="font-mono text-[12.5px] text-faint">
                {t('order.modal.sentRef', { id: publicId })}
              </p>
            ) : null}
            {phase === 'stored' ? (
              <p className="rounded-xl bg-notebg px-4 py-3 text-[13px] leading-relaxed text-muted">
                {t('order.modal.savedNotEmailed')}
              </p>
            ) : null}
            <button
              type="button"
              onClick={close}
              className="mt-1 self-start rounded-full bg-btn px-6 py-2.5 text-sm font-bold text-white"
            >
              {t('common.close')}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
          <aside className="lg:sticky lg:top-6 lg:order-last" aria-label={tierName}>
            <div className="grimoire p-2">
              <Slideshow
                images={tier.images}
                alt={`${form.commissionStyle} ${tierName}`}
                sizes="(min-width: 1024px) 340px, 90vw"
                className="aspect-[4/3] w-full rounded-[10px] lg:aspect-[4/5]"
                prevLabel={t('common.prev')}
                nextLabel={t('common.next')}
              />
              <div className="flex items-baseline justify-between gap-3 px-1.5 pb-1 pt-3">
                <span className="min-w-0">
                  <span className="block text-[11.5px] uppercase tracking-[.14em] text-faint">{form.commissionStyle}</span>
                  <span className="block font-display text-[21px] font-semibold leading-tight text-ink">{tierName}</span>
                </span>
                <span className="flex-none text-right">
                  <span className="block font-display text-[22px] font-bold leading-none text-accent2">{usdLabel(tier.usd)}</span>
                  <span className="text-[11.5px] text-faint">{idrLabel(tier.idrK)} / {t('pricing.estimator.perChar')}</span>
                </span>
              </div>
            </div>
          </aside>
          <form onSubmit={submit} noValidate className="flex flex-col gap-5">
            {banner ? (
              <p role="alert" className="rounded-xl bg-notebg px-4 py-3 text-[13px] text-ink">
                {banner}
              </p>
            ) : null}

            <Field label={t('order.modal.contactLabel')} required requiredText={t('common.required')}>
              <div className="flex flex-wrap gap-2">
                {CONTACT_METHODS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={form.preferredContact === c.value}
                    onClick={() => update('preferredContact', c.value)}
                    className={pillClass(form.preferredContact === c.value)}
                  >
                    {c.icon ? <BrandIcon name={c.icon} size={15} /> : null}
                    {c.value}
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t('order.modal.styleLabel')} required requiredText={t('common.required')}>
              <div className="flex flex-wrap gap-2">
                {STYLE_KEYS.map((style) => (
                  <button
                    key={style}
                    type="button"
                    aria-pressed={form.commissionStyle === style}
                    onClick={() => {
                      update('commissionStyle', style);
                      update('type', pricing[style][0].type);
                    }}
                    className={pillClass(form.commissionStyle === style)}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t('order.modal.cropLabel')} required requiredText={t('common.required')}>
              <div className="flex flex-wrap gap-2">
                {crops.map((crop) => (
                  <button
                    key={crop}
                    type="button"
                    aria-pressed={form.type === crop}
                    onClick={() => update('type', crop)}
                    className={pillClass(form.type === crop)}
                  >
                    {crop}
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t('order.modal.charsLabel')}>
              <div className="flex items-center gap-3">
                <StepButton
                  label="−"
                  disabled={form.characterCount <= MIN_CHARACTERS}
                  onClick={() => update('characterCount', form.characterCount - 1)}
                />
                <span className="min-w-5 text-center text-sm font-bold text-ink">
                  {form.characterCount}
                </span>
                <StepButton
                  label="+"
                  disabled={form.characterCount >= MAX_CHARACTERS}
                  onClick={() => update('characterCount', form.characterCount + 1)}
                />
              </div>
            </Field>

            <Field label={t('order.modal.backgroundLabel')} required requiredText={t('common.required')}>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={form.background === 'Simple'}
                  onClick={() => update('background', 'Simple')}
                  className={pillClass(form.background === 'Simple')}
                >
                  {t('order.modal.backgroundSimple')}
                </button>
                <button
                  type="button"
                  aria-pressed={form.background === 'Complex'}
                  onClick={() => update('background', 'Complex')}
                  className={pillClass(form.background === 'Complex')}
                >
                  {t('order.modal.backgroundComplex')}
                  <span className="text-[11.5px] font-semibold text-faint2">
                    {price(t('pricing.estimator.complexNote'))}
                  </span>
                </button>
              </div>
            </Field>

            <Field label={t('order.modal.paymentLabel')} required requiredText={t('common.required')}>
              <div className="flex flex-wrap gap-2">
                {PAYMENTS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    aria-pressed={form.paymentMethod === p.value}
                    onClick={() => update('paymentMethod', p.value)}
                    className={pillClass(form.paymentMethod === p.value)}
                  >
                    {p.icon ? <BrandIcon name={p.icon} size={15} /> : null}
                    {p.value}
                    {p.value === 'PayPal' ? (
                      <span className="text-[11.5px] font-semibold text-faint2">
                        {t('order.modal.paypalNote')}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </Field>

            <div className="flex items-baseline justify-between gap-3 rounded-xl bg-notebg px-4 py-3">
              <span className="text-[12.5px] text-muted">{t('order.modal.estimate')}</span>
              <span className="text-[15px] font-extrabold text-accent2">{est.label}</span>
            </div>
            {form.background === 'Complex' ? (
              <p className="-mt-2 px-1 text-[12px] leading-snug text-muted">{price(t('pricing.estimator.complexHint'))}</p>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t('order.modal.nameLabel')}
                requiredText={t('common.required')}
                placeholder={t('order.modal.namePlaceholder')}
                value={form.name}
                error={fieldErrors.name}
                onChange={(v) => update('name', v)}
              />
              <TextField
                label={t('order.modal.contactValueLabel')}
                requiredText={t('common.required')}
                placeholder={t('order.modal.contactValuePlaceholder')}
                value={form.contactLink}
                error={fieldErrors.contactLink ?? fieldErrors.email}
                onChange={(v) => update('contactLink', v)}
              />
            </div>

            <TextField
              label={t('order.modal.descriptionLabel')}
              requiredText={t('common.required')}
              placeholder={t('order.modal.descriptionPlaceholder')}
              value={form.characterDescription}
              error={fieldErrors.characterDescription}
              onChange={(v) => update('characterDescription', v)}
              multiline
            />

            <TextField
              label={t('order.modal.referencesLabel')}
              optionalText={t('common.optional')}
              placeholder={t('order.modal.referencesPlaceholder')}
              value={form.references}
              error={fieldErrors.references}
              onChange={(v) => update('references', v)}
            />

            <label className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted">
              <input
                type="checkbox"
                checked={form.tos}
                onChange={(e) => update('tos', e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--btn)]"
              />
              <span>
                {t('order.modal.agreePrefix')}{' '}
                <a href="#terms" onClick={close} className="text-accent underline">
                  {t('order.modal.termsLink')}
                </a>{' '}
                {t('order.modal.agreeSuffix')}
              </span>
            </label>
            {fieldErrors.tos ? (
              <p className="-mt-3 text-[12.5px] text-rose-400">{fieldErrors.tos}</p>
            ) : null}

            {/* Honeypot — hidden from people and assistive tech alike. */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={form.website}
              onChange={(e) => update('website', e.target.value)}
              className="hidden"
            />

            <div>
              <button
                type="submit"
                disabled={sending}
                className="w-full rounded-full bg-btn px-6 py-3.5 text-[15px] font-bold text-white transition enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {sending ? t('order.modal.sending') : t('order.modal.submit')}
              </button>

              {phase === 'failed' ? (
                <div className="mt-3 flex flex-col gap-2 rounded-xl bg-notebg px-4 py-3">
                  <p className="text-[13px] font-bold text-ink">{t('order.modal.failed')}</p>
                  <p className="text-[13px] leading-relaxed text-muted">
                    {banner ?? t('order.modal.failedBody')}
                  </p>
                  {mailtoUrl ? (
                    <a href={mailtoUrl} className="text-[13px] font-bold text-accent2 underline">
                      {t('order.modal.emailInstead')}
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          </form>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  requiredText,
  children,
}: {
  label: string;
  required?: boolean;
  requiredText?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="border-0 p-0">
      <legend className="mb-2.5 flex items-center gap-2 p-0 text-sm font-semibold text-ink">
        {label}
        {required && requiredText ? (
          <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-bold text-accent2">
            {requiredText}
          </span>
        ) : null}
      </legend>
      {children}
    </fieldset>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label === '+' ? 'increase' : 'decrease'}
      className="flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-border bg-inputbg text-sm font-bold text-muted transition enabled:hover:border-accent disabled:opacity-40"
    >
      {label}
    </button>
  );
}

function TextField({
  label,
  requiredText,
  optionalText,
  placeholder,
  value,
  error,
  onChange,
  multiline,
}: {
  label: string;
  requiredText?: string;
  optionalText?: string;
  placeholder: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-semibold text-ink">
        {label}
        {requiredText ? (
          <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-bold text-accent2">
            {requiredText}
          </span>
        ) : null}
        {optionalText ? (
          <span className="rounded-full bg-chipbg px-2 py-0.5 text-[11px] font-bold text-faint">
            {optionalText}
          </span>
        ) : null}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={4}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${inputClass} resize-y`}
        />
      ) : (
        <input
          id={id}
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={inputClass}
        />
      )}
      {error ? (
        <p id={errorId} className="text-[12.5px] text-rose-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
