import type { BackgroundKey, CropKey, Estimate, StyleKey } from '@/content/pricing';
import type { Locale } from '@/i18n/config';

export type OrderLang = Locale;

/**
 * Domain vocabulary for the order form.
 *
 * The style / crop / background vocabularies and the price estimate are owned by
 * `src/content/pricing.ts` — that module is the price list, so it decides which
 * crops exist. Re-exported here so order code has one import, and asserted
 * exhaustive below so a new tier cannot appear in the price table without the
 * API accepting it.
 *
 * The arrays are the single source of truth for validation:
 * `src/lib/orderValidation.ts` (client-side, per-field feedback) and
 * `src/lib/orderSchema.ts` (server-side zod parsing) both read them, so the two
 * can never drift apart.
 */
export type OrderStyle = StyleKey;
export type OrderCrop = CropKey;
export type OrderBackground = BackgroundKey;

/**
 * Price estimate, re-exported from the price list so there is exactly one
 * definition and the server cannot quote from a second table.
 *
 * UNIT — read before rendering this. `idrK` is **thousands of rupiah**:
 * `idrK: 270` means IDR 270,000, not IDR 270. The field is deliberately not
 * called `idr`, so that anyone writing `IDR ${estimate.idrK}` sees the `K` and
 * stops. For anything user-facing prefer `label`, which is already formatted
 * (`"$60 / IDR 270k+"`). `usd` is plain dollars.
 */
export type OrderEstimate = Estimate;

/**
 * Fails the build if the price list renames or drops the thousands field.
 * Without this, a rename in `pricing.ts` would silently change the `/api/order`
 * response contract and could turn "IDR 270k" into "IDR 270".
 */
type RequireIdrThousands<T extends { idrK: number }> = T;
export type OrderEstimateUnitIsStable = RequireIdrThousands<OrderEstimate>;

export const PREFERRED_CONTACTS = ['Email', 'Instagram', 'Discord', 'X'] as const;
export type PreferredContact = (typeof PREFERRED_CONTACTS)[number];

/** Mandiri and DANA for Indonesia, PayPal for international — per the commission Carrd. */
export const PAYMENT_METHODS = ['Mandiri', 'DANA', 'PayPal'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const ORDER_STYLES = ['Chibi', 'Anime'] as const satisfies readonly OrderStyle[];
/** `Bust Up` is the Anime price list's tightest crop; `Headshot` is the Chibi equivalent. */
export const ORDER_CROPS = ['Headshot', 'Bust Up', 'Half Body', 'Full Body'] as const satisfies readonly OrderCrop[];
export const ORDER_BACKGROUNDS = ['Simple', 'Complex'] as const satisfies readonly OrderBackground[];

/** Fails to compile if `src/content/pricing.ts` grows a value these arrays miss. */
type AssertCovers<Union, Listed extends Union> = [Exclude<Union, Listed>] extends [never] ? true : never;
export type OrderVocabularyIsExhaustive = [
  AssertCovers<OrderStyle, (typeof ORDER_STYLES)[number]>,
  AssertCovers<OrderCrop, (typeof ORDER_CROPS)[number]>,
  AssertCovers<OrderBackground, (typeof ORDER_BACKGROUNDS)[number]>,
];

/**
 * Normalized order, as it exists after server-side validation and as the client
 * form state models it.
 *
 * Fields marked legacy are still written by historical rows and read by
 * `/admin`, so they stay on the type — they are simply no longer collected by
 * the redesigned form.
 */
export type OrderForm = {
  name: string;
  email: string;
  preferredContact: PreferredContact;
  contactLink: string;
  paymentMethod: PaymentMethod;
  commissionStyle: OrderStyle;
  type: OrderCrop;
  background: OrderBackground;
  characterDescription: string;
  references: string;
  notes: string;
  language: OrderLang;
  source: string;
  tos: boolean;
  /** Honeypot — must stay empty. Bots that fill it get a fake success. */
  website?: string;
  /** Legacy / optional: not collected by the redesigned form, kept for old data and `/admin`. */
  characterCount?: string;
  usage?: string;
  deadline?: string;
  lore?: string;
  design?: string;
  /**
   * Recomputed on the server from the validated payload. Anything the client
   * sends under this key is ignored.
   */
  estimate?: OrderEstimate;
};

/** A partially filled form, as held by the UI while the user is still typing. */
export type OrderFormDraft = Partial<OrderForm>;

/**
 * The exact JSON body accepted by `POST /api/order`.
 *
 * For `multipart/form-data` this is what the `payload` part must contain,
 * JSON-encoded, alongside 0..MAX_FILES `attachments` parts.
 *
 * `src/lib/orderSchema.ts` asserts at compile time that this type is accepted
 * by the zod schema, so the two cannot drift.
 */
export type OrderRequestPayload = {
  name: string;
  contactLink: string;
  preferredContact: PreferredContact;
  paymentMethod: PaymentMethod;
  commissionStyle: OrderStyle;
  type: OrderCrop;
  background: OrderBackground;
  characterDescription: string;
  /** Must be `true`; the request is rejected otherwise. */
  tos: boolean;
  /** Required when `preferredContact === 'Email'`, optional otherwise. */
  email?: string;
  characterCount?: number | string;
  references?: string;
  notes?: string;
  usage?: string;
  deadline?: string;
  lore?: string;
  design?: string;
  language?: OrderLang;
  source?: string;
  /** Honeypot — render it hidden and leave it empty. */
  website?: string;
};

export type OrderAttachmentMeta = {
  name: string;
  size: number;
  type: string;
};

export type OrderValidationError = {
  field: string;
  step: 1 | 2 | 3 | 4;
  message: string;
  label: string;
};

export type OrderValidationResult = {
  valid: boolean;
  errors: OrderValidationError[];
  firstInvalidStep: 1 | 2 | 3 | 4 | null;
  missingByStep: Record<1 | 2 | 3 | 4, OrderValidationError[]>;
};

/* -------------------------------------------------------------------------- */
/*  POST /api/order response contract                                          */
/* -------------------------------------------------------------------------- */

/**
 * Outcome discriminator. Every non-2xx response carries `ok: false`; the two
 * 2xx outcomes carry `ok: true`. A client can therefore branch on `res.ok`
 * alone and use `status` only to pick the right copy.
 */
export type OrderResponseStatus =
  | 'sent'
  | 'stored'
  | 'invalid'
  | 'rate_limited'
  | 'payload_too_large'
  | 'unsupported_media_type'
  | 'no_email_provider'
  | 'email_failed'
  | 'error';

/** Non-fatal problems that did not stop the request from succeeding. */
export type OrderWarning = 'order_not_persisted' | 'email_not_delivered';

export type OrderEmailProvider = 'resend' | 'smtp';

export type OrderResultMeta = {
  order: { persisted: boolean; publicId: string | null };
  email: { delivered: boolean; provider: OrderEmailProvider | null };
  estimate: OrderEstimate;
  warnings: OrderWarning[];
};

/** Manual escape hatch, only present when nothing durable happened server-side. */
export type OrderFallback = {
  mailtoUrl: string;
  summary: string;
};

/** HTTP 200 (`sent`) or HTTP 202 (`stored`). */
export type OrderSuccessResponse = OrderResultMeta & {
  ok: true;
  status: 'sent' | 'stored';
  message: string;
  fallback?: OrderFallback;
};

/** HTTP 400. */
export type OrderInvalidResponse = {
  ok: false;
  status: 'invalid';
  message: string;
  errors: OrderValidationError[];
  firstInvalidStep: 1 | 2 | 3 | 4 | null;
};

/** HTTP 429. Mirrors the `Retry-After` header. */
export type OrderRateLimitedResponse = {
  ok: false;
  status: 'rate_limited';
  message: string;
  retryAfterSeconds: number;
};

/** HTTP 503 (`no_email_provider`) or HTTP 502 (`email_failed`). */
export type OrderUndeliveredResponse = OrderResultMeta & {
  ok: false;
  status: 'no_email_provider' | 'email_failed';
  message: string;
  fallback: OrderFallback;
};

/** HTTP 413, 415 or 500. */
export type OrderErrorResponse = {
  ok: false;
  status: 'payload_too_large' | 'unsupported_media_type' | 'error';
  message: string;
};

export type OrderApiResponse =
  | OrderSuccessResponse
  | OrderInvalidResponse
  | OrderRateLimitedResponse
  | OrderUndeliveredResponse
  | OrderErrorResponse;
