'use client';

import Image from 'next/image';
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
import { idrLabel, ratesFrom, usdLabel } from '@/lib/cms/content';
import { useContent } from './cms/ContentProvider';
import { Slideshow } from './cms/Slideshow';
import { usePriceText } from './cms/usePriceText';
import { onOpenOrder, type OrderPrefill } from '@/lib/orderBus';
import { BrandIcon, type BrandIconName } from './BrandIcon';
import { ORDER_LIMITS } from '@/lib/orderValidation';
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

/** Answers survive a reload or a discarded phone tab, but not the end of the visit. */
const DRAFT_KEY = 'rinnoz-order-draft';

function readDraft(): Partial<FormState> {
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return {};
    const { name, contactLink, email, characterDescription, references, preferredContact } = raw as Record<string, unknown>;
    const texts = Object.fromEntries(
      Object.entries({ name, contactLink, email, characterDescription, references }).filter(([, v]) => typeof v === 'string'),
    );
    const method = CONTACT_METHODS.find((c) => c.value === preferredContact);
    return { ...texts, ...(method ? { preferredContact: method.value } : {}) };
  } catch {
    return {};
  }
}

function writeDraft(form: FormState | null) {
  try {
    if (!form) return sessionStorage.removeItem(DRAFT_KEY);
    const { name, contactLink, email, characterDescription, references, preferredContact } = form;
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ name, contactLink, email, characterDescription, references, preferredContact }));
  } catch {
    /* storage blocked: the form still works */
  }
}

const inputClass =
  'w-full rounded-input border border-line bg-inputbg px-3.5 py-3 text-[1rem] text-ink transition-colors placeholder:text-faint focus:border-accent';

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
  const sentRef = useRef<HTMLParagraphElement>(null);
  const pressedBackdrop = useRef(false);
  const touched = useRef(false);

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
    touched.current = true;
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }, []);

  const done = phase === 'sent' || phase === 'stored';

  const close = useCallback(() => {
    setOpen(false);
    // Leaving mid-send must not unlock a second submit; reopening shows the answer.
    if (phase === 'sending') return;
    setPhase('idle');
    setBanner(null);
    // A finished order leaves only who you are, so the next one is not sent twice by accident.
    if (done) setForm((prev) => ({ ...prev, characterDescription: '', references: '', tos: false }));
  }, [phase, done]);

  useEffect(() => {
    const draft = readDraft();
    if (Object.keys(draft).length) setForm((prev) => ({ ...prev, ...draft }));
  }, []);

  useEffect(() => {
    if (touched.current) writeDraft(done ? null : form);
  }, [form, done]);

  // The form is gone after a send, so focus moves to the confirmation.
  useEffect(() => {
    if (done) sentRef.current?.focus();
  }, [done]);

  // Opened by the order bus (CTAs, pricing card, lightbox) or a `#order` hash.
  useEffect(() => {
    const applyPrefill = (prefill: OrderPrefill) => {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      setForm((prev) => {
        const style = (prefill.commissionStyle as StyleKey) ?? prev.commissionStyle;
        const valid = pricing[style].map((tier) => tier.type);
        // A plain "order" button keeps the size already picked, e.g. after a detour to the terms.
        const crop = [prefill.type, prev.type].find((type) => type && valid.includes(type)) ?? valid[0];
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
  const closeLatest = useRef(close);
  closeLatest.current = close;
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLatest.current();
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
      restoreFocusRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = t('order.errors.name');
    if (!form.contactLink.trim()) errors.contactLink = t('order.errors.contactValue');
    if (form.preferredContact === 'Email' && !EMAIL_RE.test(form.contactLink.trim())) {
      errors.contactLink = t('order.errors.contactValueEmail');
    }
    if (form.preferredContact !== 'Email' && form.email.trim() && !EMAIL_RE.test(form.email.trim())) {
      errors.email = t('order.errors.contactValueEmail');
    }
    if (!form.characterDescription.trim()) {
      errors.characterDescription = t('order.errors.description');
    }
    (['name', 'contactLink', 'email', 'characterDescription', 'references'] as const).forEach((key) => {
      if (form[key].trim().length > ORDER_LIMITS[key]) errors[key] = t('order.errors.tooLong');
    });
    if (!form.tos) errors.tos = t('order.errors.tos');
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function focusFirstError() {
    window.setTimeout(() => dialogRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (phase === 'sending') return;
    setBanner(null);
    if (!validate()) {
      // Take the visitor to the first problem; on phones it is usually off screen.
      focusFirstError();
      return;
    }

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
      // Links shared from Instagram or Facebook carry long tracking codes; the server caps this field.
      source: window.location.href.slice(0, ORDER_LIMITS.source),
      website: form.website,
      email: (form.preferredContact === 'Email' ? form.contactLink : form.email).trim() || undefined,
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
          // The server names the checkbox `terms`; an email-first contact has no separate email field.
          const field = err.field === 'terms' ? 'tos' : err.field === 'email' && form.preferredContact === 'Email' ? 'contactLink' : err.field;
          next[field] ??= err.message;
        });
        setFieldErrors(next);
        setPhase('idle');
        setBanner(t('order.errors.generic'));
        focusFirstError();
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
  const byEmail = form.preferredContact === 'Email';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-[rgba(18,6,33,.86)] px-0 py-0 sm:px-4 sm:py-10"
      // Only a press that starts and ends on the backdrop closes it, not a text selection dragged out of a field.
      onMouseDown={(e) => (pressedBackdrop.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (pressedBackdrop.current && e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full rz-announce-panel min-h-full bg-card p-5 shadow-shad sm:min-h-0 sm:rounded-card sm:p-9 ${done ? 'max-w-[640px]' : 'max-w-[640px] lg:max-w-[1040px]'}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="font-display text-[2.6rem] font-semibold leading-none text-ink">
              {t('order.modal.title')}
            </h2>
            <p className="mt-2 text-[1rem] text-muted">
              {t('order.modal.sentTo', { email: orderEmail })}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label={t('common.close')}
            className="grid h-11 w-11 shrink-0 place-items-center text-[1.2rem] text-ink transition-colors hover:text-accent"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        {done ? (
          <div className="flex flex-col gap-3 py-2">
            <p ref={sentRef} tabIndex={-1} className="font-display text-[2rem] font-semibold leading-none text-ink outline-none">{t('order.modal.sent')}</p>
            <p className="text-[1.03rem] leading-relaxed text-muted">{t('order.modal.sentBody')}</p>
            {publicId ? (
              <p className="text-[1rem] text-faint">
                {t('order.modal.sentRef', { id: publicId })}
              </p>
            ) : null}
            {phase === 'stored' ? (
              <p className="rounded-card bg-notebg px-4 py-3 text-[1rem] leading-relaxed text-muted">
                {t('order.modal.savedNotEmailed')}
              </p>
            ) : null}
            <button
              type="button"
              onClick={close}
              className="btn-spell mt-2 self-start"
            >
              {t('common.close')}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
          <aside className="lg:sticky lg:top-6 lg:order-last" aria-label={tierName}>
            <div className="flex items-center overflow-hidden rounded-card bg-chipbg lg:block">
              {/* phones get a thumbnail, so the form itself starts on the first screen */}
              <Image src={tier.images[0].sm} alt="" width={96} height={96} className="h-[84px] w-[84px] flex-none object-cover lg:hidden" />
              <Slideshow
                images={tier.images}
                alt={`${form.commissionStyle} ${tierName}`}
                sizes="340px"
                className="hidden aspect-[4/5] w-full lg:block"
                prevLabel={t('common.prev')}
                nextLabel={t('common.next')}
                pauseLabel={t('common.pause')}
                playLabel={t('common.play')}
              />
              <div className="flex flex-1 items-baseline justify-between gap-3 px-4 py-4">
                <span className="min-w-0">
                  <span className="block text-[.95rem] text-muted">{form.commissionStyle}</span>
                  <span className="block text-[1.2rem] font-bold leading-tight text-ink">{tierName}</span>
                </span>
                <span className="flex-none text-right">
                  <span className="block text-[1.2rem] font-bold leading-tight text-ink">{usdLabel(tier.usd)}</span>
                  <span className="text-[.93rem] text-muted">{idrLabel(tier.idrK)} / {t('pricing.estimator.perChar')}</span>
                </span>
              </div>
            </div>
          </aside>
          <form onSubmit={submit} noValidate className="flex flex-col gap-7">
            {banner && phase === 'idle' ? (
              <p role="alert" className="rounded-card border border-error px-4 py-3 text-[1rem] text-ink">
                {banner}
              </p>
            ) : null}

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
                    className="choice"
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
                    className="choice"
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
                  name={`${t('common.less')}, ${t('order.modal.charsLabel')}`}
                  disabled={form.characterCount <= MIN_CHARACTERS}
                  onClick={() => update('characterCount', form.characterCount - 1)}
                />
                <span aria-live="polite" className="min-w-6 text-center text-[1.2rem] font-bold text-ink">
                  {form.characterCount}
                </span>
                <StepButton
                  label="+"
                  name={`${t('common.more')}, ${t('order.modal.charsLabel')}`}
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
                  className="choice"
                >
                  {t('order.modal.backgroundSimple')}
                </button>
                <button
                  type="button"
                  aria-pressed={form.background === 'Complex'}
                  onClick={() => update('background', 'Complex')}
                  className="choice"
                >
                  {t('order.modal.backgroundComplex')}
                  <span className="text-[.9rem] font-medium opacity-80">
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
                    className="choice"
                  >
                    {p.icon ? <BrandIcon name={p.icon} size={15} /> : null}
                    {p.value}
                    {p.value === 'PayPal' ? (
                      <span className="text-[.9rem] font-medium opacity-80">
                        {t('order.modal.paypalNote')}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </Field>

            <div aria-live="polite" className="flex items-baseline justify-between gap-3 border-y border-border py-4">
              <span className="text-[1rem] text-muted">{t('order.modal.estimate')}</span>
              <span className="text-[1.4rem] font-bold leading-none text-ink">{est.label}</span>
            </div>
            {form.background === 'Complex' ? (
              <p className="-mt-3 text-[.95rem] leading-snug text-muted">{price(t('pricing.estimator.complexHint'))}</p>
            ) : null}

            <Field label={t('order.modal.contactLabel')} required requiredText={t('common.required')}>
              <div className="flex flex-wrap gap-2">
                {CONTACT_METHODS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={form.preferredContact === c.value}
                    onClick={() => update('preferredContact', c.value)}
                    className="choice"
                  >
                    {c.icon ? <BrandIcon name={c.icon} size={15} /> : null}
                    {c.value}
                  </button>
                ))}
              </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t('order.modal.nameLabel')}
                requiredText={t('common.required')}
                placeholder={t('order.modal.namePlaceholder')}
                value={form.name}
                error={fieldErrors.name}
                autoComplete="nickname"
                onChange={(v) => update('name', v)}
              />
              <TextField
                label={t('order.modal.contactValueLabel')}
                requiredText={t('common.required')}
                placeholder={t(byEmail ? 'order.modal.contactEmailPlaceholder' : 'order.modal.contactValuePlaceholder')}
                value={form.contactLink}
                error={fieldErrors.contactLink}
                email={byEmail}
                autoComplete={byEmail ? 'email' : 'off'}
                onChange={(v) => update('contactLink', v)}
              />
              {byEmail ? null : (
                <div className="sm:col-span-2">
                  <TextField
                    label={t('order.modal.emailLabel')}
                    optionalText={t('common.optional')}
                    placeholder={t('order.modal.contactEmailPlaceholder')}
                    value={form.email}
                    error={fieldErrors.email}
                    email
                    autoComplete="email"
                    onChange={(v) => update('email', v)}
                  />
                </div>
              )}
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

            <label className="flex items-start gap-3 text-[1rem] font-normal leading-relaxed text-muted">
              <input
                type="checkbox"
                checked={form.tos}
                aria-required="true"
                aria-invalid={fieldErrors.tos ? true : undefined}
                aria-describedby={fieldErrors.tos ? `${titleId}-tos` : undefined}
                onChange={(e) => update('tos', e.target.checked)}
                className="check mt-0.5 h-5 w-5 shrink-0"
              />
              <span>
                {t('order.modal.agreePrefix')}{' '}
                <a href="#terms" onClick={close} className="link text-ink">
                  {t('order.modal.termsLink')}
                </a>{' '}
                {t('order.modal.agreeSuffix')}
              </span>
            </label>
            {fieldErrors.tos ? (
              <p id={`${titleId}-tos`} className="-mt-4 text-[.95rem] text-error">{fieldErrors.tos}</p>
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
                className="btn-spell w-full text-[1.08rem]"
              >
                {sending ? t('order.modal.sending') : t('order.modal.submit')}
              </button>

              {phase === 'failed' ? (
                <div role="alert" className="mt-3 flex flex-col gap-2 rounded-card border border-error px-4 py-3">
                  <p className="text-[1rem] font-bold text-ink">{t('order.modal.failed')}</p>
                  <p className="text-[1rem] leading-relaxed text-muted">
                    {banner ?? t('order.modal.failedBody')}
                  </p>
                  {mailtoUrl ? (
                    <a href={mailtoUrl} className="link text-[1rem] font-semibold text-ink">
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
      <legend className="mb-2.5 flex items-baseline gap-2 p-0 text-[1rem] font-semibold text-ink">
        {label}
        {required && requiredText ? (
          <span className="text-[.88rem] font-normal text-faint">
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
  name,
  disabled,
  onClick,
}: {
  label: string;
  name: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={name}
      className="stepper"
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
  email,
  autoComplete,
}: {
  label: string;
  requiredText?: string;
  optionalText?: string;
  placeholder: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  /** Email keyboard on phones. Validation stays ours, so the message is in the visitor's language. */
  email?: boolean;
  autoComplete?: string;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-baseline gap-2 text-[1rem] font-semibold text-ink">
        {label}
        {requiredText ? (
          <span className="text-[.88rem] font-normal text-faint">
            {requiredText}
          </span>
        ) : null}
        {optionalText ? (
          <span className="text-[.88rem] font-normal text-faint">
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
          aria-required={requiredText ? true : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${inputClass} resize-y`}
        />
      ) : (
        <input
          id={id}
          type="text"
          inputMode={email ? 'email' : undefined}
          autoComplete={autoComplete}
          autoCapitalize={email || autoComplete === 'off' ? 'none' : undefined}
          spellCheck={email || autoComplete === 'off' ? false : undefined}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-required={requiredText ? true : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={inputClass}
        />
      )}
      {error ? (
        <p id={errorId} className="text-[.95rem] text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
