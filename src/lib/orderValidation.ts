import { MAX_CHARACTERS, MIN_CHARACTERS } from '@/content/pricing';
import type { Locale } from '@/i18n/config';
import {
  ORDER_BACKGROUNDS,
  ORDER_CROPS,
  ORDER_STYLES,
  PAYMENT_METHODS,
  PREFERRED_CONTACTS,
  type OrderAttachmentMeta,
  type OrderFormDraft,
  type OrderValidationError,
  type OrderValidationResult,
} from '@/types/order';

/**
 * Order rules shared by the browser and by `POST /api/order`.
 *
 * This module is import-safe on the client (no `server-only`, no zod). The
 * server does not re-implement any of it: `src/lib/orderSchema.ts` builds its
 * zod schema out of the constants exported here, so there is exactly one set of
 * limits and one set of allowed values.
 */

export const MAX_FILES = 5;
export const MAX_FILE_SIZE = 8 * 1024 * 1024;
/**
 * Cap on all attachments combined. Deliberately lower than
 * `MAX_FILES * MAX_FILE_SIZE` (40 MB) because most receiving mail servers
 * reject messages above ~25 MB.
 */
export const MAX_TOTAL_ATTACHMENT_SIZE = 16 * 1024 * 1024;
export const ALLOWED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
] as const;

/**
 * Whole-body ceilings enforced before parsing, so an oversized request is
 * rejected instead of buffered.
 *
 * The JSON ceiling is far above the sum of the field limits below — the slack
 * absorbs JSON escaping and multi-byte characters.
 */
export const MAX_JSON_PAYLOAD_BYTES = 128 * 1024;
export const MAX_MULTIPART_BYTES = MAX_TOTAL_ATTACHMENT_SIZE + MAX_JSON_PAYLOAD_BYTES + 1024 * 1024;

/** Per-field character ceilings. Enforced identically on both sides. */
export const ORDER_LIMITS = {
  name: 80,
  email: 254,
  contactLink: 200,
  usage: 120,
  deadline: 120,
  characterDescription: 4000,
  lore: 4000,
  design: 2000,
  references: 2000,
  notes: 2000,
  source: 300,
  website: 100,
} as const;

export type OrderLimitField = keyof typeof ORDER_LIMITS;

/** Which wizard step owns each field, used to jump the user to the right page. */
const FIELD_STEPS: Record<string, 1 | 2 | 3 | 4> = {
  name: 1,
  email: 1,
  preferredContact: 1,
  contactLink: 1,
  commissionStyle: 2,
  type: 2,
  characterCount: 2,
  background: 2,
  usage: 2,
  deadline: 2,
  paymentMethod: 2,
  characterDescription: 3,
  lore: 3,
  design: 3,
  references: 3,
  notes: 3,
  attachments: 3,
  terms: 4,
  tos: 4,
};

/**
 * Copy lives here rather than in `src/i18n/dictionaries.ts` on purpose.
 *
 * These strings are produced by the API as well as the form, and the dictionary
 * is UI-owned: when its shape changes, every lookup silently degrades to the raw
 * key and the owner receives an email reading "name: ... preferredContact: ...".
 * Keeping the server's copy self-contained removes that failure mode. The UI is
 * free to ignore `message`/`label` and render its own copy keyed off `field`.
 */
const COPY = {
  id: {
    labels: {
      name: 'Nama / handle',
      email: 'Email',
      preferredContact: 'Kontak utama',
      contactLink: 'Kontak',
      paymentMethod: 'Metode pembayaran',
      commissionStyle: 'Style',
      type: 'Crop',
      characterCount: 'Jumlah karakter',
      background: 'Background',
      usage: 'Penggunaan',
      deadline: 'Deadline',
      characterDescription: 'Deskripsi komisi',
      lore: 'Lore',
      design: 'Design',
      references: 'Link referensi',
      notes: 'Catatan',
      attachments: 'File referensi',
      terms: 'Ketentuan',
      source: 'Sumber',
      website: 'Website',
      form: 'Form',
    } as Record<string, string>,
    errors: {
      name: 'Isi nama atau handle kamu.',
      preferredContact: 'Pilih cara kontak yang kamu mau.',
      contactLink: 'Isi kontak yang bisa aku hubungi.',
      emailRequired: 'Isi alamat email yang valid kalau kontak utamanya Email.',
      emailInvalid: 'Alamat emailnya sepertinya belum benar.',
      commissionStyle: 'Pilih style-nya.',
      type: 'Pilih crop-nya.',
      background: 'Pilih background-nya.',
      paymentMethod: 'Pilih metode pembayaran.',
      characterCount: `Jumlah karakter antara ${MIN_CHARACTERS}–${MAX_CHARACTERS}.`,
      characterDescription: 'Ceritakan sedikit tentang komisi yang kamu mau.',
      terms: 'Setujui ketentuan dulu sebelum mengirim.',
      incomplete: 'Ada yang belum pas. Cek lagi isiannya.',
    } as Record<string, string>,
  },
  en: {
    labels: {
      name: 'Name / handle',
      email: 'Email',
      preferredContact: 'Preferred contact',
      contactLink: 'Contact',
      paymentMethod: 'Payment method',
      commissionStyle: 'Style',
      type: 'Crop',
      characterCount: 'Character count',
      background: 'Background',
      usage: 'Usage',
      deadline: 'Deadline',
      characterDescription: 'Commission description',
      lore: 'Lore',
      design: 'Design',
      references: 'Reference links',
      notes: 'Notes',
      attachments: 'Reference files',
      terms: 'Terms',
      source: 'Source',
      website: 'Website',
      form: 'Form',
    } as Record<string, string>,
    errors: {
      name: 'Add your name or handle.',
      preferredContact: 'Choose how you want to be contacted.',
      contactLink: 'Add a contact I can reach you at.',
      emailRequired: 'Add a valid email address when Email is your contact method.',
      emailInvalid: 'That email address does not look quite right.',
      commissionStyle: 'Pick a style.',
      type: 'Pick a crop.',
      background: 'Pick a background.',
      paymentMethod: 'Pick a payment method.',
      characterCount: `Character count must be between ${MIN_CHARACTERS} and ${MAX_CHARACTERS}.`,
      characterDescription: 'Tell me a little about the commission you want.',
      terms: 'Please accept the terms before submitting.',
      incomplete: 'Something is off. Give the fields another look.',
    } as Record<string, string>,
  },
} as const;

/**
 * Order copy is authored in `id` and `en` only. The site also has a `jp`
 * locale (`src/i18n/config.ts`), which has no order copy of its own and so
 * resolves to `FALLBACK_LOCALE` — the same fallback the UI dictionary uses, so
 * a Japanese visitor does not get English chrome around Indonesian errors.
 *
 * Every locale branch in this file, in `mailto.ts` and in the order route goes
 * through here, so adding a fourth locale is a one-line change.
 */
export type CopyLocale = keyof typeof COPY;

export function copyLocale(locale: Locale): CopyLocale {
  // `'en'` is spelled out rather than read from `FALLBACK_LOCALE` because that
  // constant is typed as the full `Locale`, which would widen this return type
  // back to something `COPY` cannot be indexed by. Keep the two in step.
  return locale === 'id' ? 'id' : 'en';
}

function copy(locale: Locale) {
  return COPY[copyLocale(locale)];
}

/** Field name -> copy key, where the two differ. */
const FIELD_LABEL_KEYS: Record<string, string> = {
  tos: 'terms',
};

function clean(v: unknown) {
  return String(v ?? '').trim();
}

export function stepForField(field: string): 1 | 2 | 3 | 4 {
  return FIELD_STEPS[field] ?? 3;
}

/** Copy for a required/format failure, e.g. `orderErrorMessage(locale, 'name')`. */
export function orderErrorMessage(locale: Locale, key: string) {
  return copy(locale).errors[key] ?? COPY.en.errors[key] ?? key;
}

export function orderFieldLabel(locale: Locale, field: string) {
  const key = FIELD_LABEL_KEYS[field] ?? field;
  return copy(locale).labels[key] ?? COPY.en.labels[key] ?? key;
}

export function orderFieldError(locale: Locale, field: string, message: string): OrderValidationError {
  return { field, step: stepForField(field), message, label: orderFieldLabel(locale, field) };
}

/* -------------------------------------------------------------------------- */
/*  Composed messages                                                          */
/* -------------------------------------------------------------------------- */
// These interpolate a limit, so they are built rather than looked up. Both
// sides call them, so both phrase the failure the same way.

export function tooLongMessage(locale: Locale, field: string, max: number) {
  const label = orderFieldLabel(locale, field);
  return copyLocale(locale) === 'id'
    ? `${label} maksimal ${max} karakter.`
    : `${label} must be ${max} characters or fewer.`;
}

export function invalidChoiceMessage(locale: Locale, field: string, allowed: readonly string[]) {
  const label = orderFieldLabel(locale, field);
  return copyLocale(locale) === 'id'
    ? `${label} harus salah satu dari: ${allowed.join(', ')}.`
    : `${label} must be one of: ${allowed.join(', ')}.`;
}

function fileMessage(locale: Locale, key: 'count' | 'type' | 'size' | 'total', name = '') {
  const mb = (n: number) => `${Math.round(n / (1024 * 1024))} MB`;
  if (copyLocale(locale) === 'id') {
    if (key === 'count') return `Maksimal ${MAX_FILES} file.`;
    if (key === 'type') return `${name}: tipe file tidak didukung.`;
    if (key === 'size') return `${name}: maksimal ${mb(MAX_FILE_SIZE)} per file.`;
    return `Total lampiran maksimal ${mb(MAX_TOTAL_ATTACHMENT_SIZE)}.`;
  }
  if (key === 'count') return `A maximum of ${MAX_FILES} files is allowed.`;
  if (key === 'type') return `${name}: unsupported file type.`;
  if (key === 'size') return `${name}: maximum ${mb(MAX_FILE_SIZE)} per file.`;
  return `Attachments must total ${mb(MAX_TOTAL_ATTACHMENT_SIZE)} or less.`;
}

export function isValidEmail(email: string) {
  return /^\S+@\S+\.\S+$/.test(clean(email));
}

export function isAllowedFileType(type: string): boolean {
  return (ALLOWED_TYPES as readonly string[]).includes(clean(type).toLowerCase());
}

/**
 * Real attachment validation — count, per-file type, per-file size and combined
 * size. The route calls this and nothing else; it used to return `[]` while the
 * route repeated every check by hand.
 */
export function validateOrderFiles(
  files: OrderAttachmentMeta[],
  locale: Locale = 'id',
): OrderValidationError[] {
  const errors: OrderValidationError[] = [];
  if (files.length > MAX_FILES) {
    errors.push(orderFieldError(locale, 'attachments', fileMessage(locale, 'count')));
  }
  let total = 0;
  for (const file of files) {
    total += Math.max(0, file.size);
    const name = clean(file.name) || 'file';
    if (!isAllowedFileType(file.type)) {
      errors.push(orderFieldError(locale, 'attachments', fileMessage(locale, 'type', name)));
    }
    if (file.size > MAX_FILE_SIZE) {
      errors.push(orderFieldError(locale, 'attachments', fileMessage(locale, 'size', name)));
    }
  }
  if (total > MAX_TOTAL_ATTACHMENT_SIZE) {
    errors.push(orderFieldError(locale, 'attachments', fileMessage(locale, 'total')));
  }
  return errors;
}

function checkLength(
  errors: OrderValidationError[],
  locale: Locale,
  field: OrderLimitField,
  value: unknown,
) {
  const max = ORDER_LIMITS[field];
  if (clean(value).length > max) {
    errors.push(orderFieldError(locale, field, tooLongMessage(locale, field, max)));
  }
}

function checkChoice(
  errors: OrderValidationError[],
  locale: Locale,
  field: string,
  value: unknown,
  allowed: readonly string[],
) {
  const v = clean(value);
  if (v && !allowed.includes(v)) {
    errors.push(orderFieldError(locale, field, invalidChoiceMessage(locale, field, allowed)));
  }
}

/**
 * Per-field feedback for the form. Safe to call on every keystroke — it never
 * touches the network and tolerates a half-filled draft.
 *
 * The server does not call this; it runs the zod schema in `orderSchema.ts`,
 * which enforces the same constants and emits errors in this same shape.
 */
export function validateOrder(
  form: OrderFormDraft,
  attachments: OrderAttachmentMeta[] = [],
  termsAccepted: boolean | undefined = form.tos,
  locale: Locale = form.language || 'id',
): OrderValidationResult {
  const errors: OrderValidationError[] = [];

  // Step 1 — contact
  if (!clean(form.name)) errors.push(orderFieldError(locale, 'name', orderErrorMessage(locale, 'name')));
  checkLength(errors, locale, 'name', form.name);

  if (!clean(form.preferredContact)) {
    errors.push(orderFieldError(locale, 'preferredContact', orderErrorMessage(locale, 'preferredContact')));
  }
  checkChoice(errors, locale, 'preferredContact', form.preferredContact, PREFERRED_CONTACTS);

  if (!clean(form.contactLink)) errors.push(orderFieldError(locale, 'contactLink', orderErrorMessage(locale, 'contactLink')));
  checkLength(errors, locale, 'contactLink', form.contactLink);

  if (form.preferredContact === 'Email' && !isValidEmail(clean(form.email))) {
    errors.push(orderFieldError(locale, 'email', orderErrorMessage(locale, 'emailRequired')));
  } else if (clean(form.email) && !isValidEmail(clean(form.email))) {
    errors.push(orderFieldError(locale, 'email', orderErrorMessage(locale, 'emailInvalid')));
  }
  checkLength(errors, locale, 'email', form.email);

  // Step 2 — commission
  if (!clean(form.commissionStyle)) {
    errors.push(orderFieldError(locale, 'commissionStyle', orderErrorMessage(locale, 'commissionStyle')));
  }
  checkChoice(errors, locale, 'commissionStyle', form.commissionStyle, ORDER_STYLES);

  if (!clean(form.type)) errors.push(orderFieldError(locale, 'type', orderErrorMessage(locale, 'type')));
  checkChoice(errors, locale, 'type', form.type, ORDER_CROPS);

  if (!clean(form.background)) errors.push(orderFieldError(locale, 'background', orderErrorMessage(locale, 'background')));
  checkChoice(errors, locale, 'background', form.background, ORDER_BACKGROUNDS);

  if (!clean(form.paymentMethod)) {
    errors.push(orderFieldError(locale, 'paymentMethod', orderErrorMessage(locale, 'paymentMethod')));
  }
  checkChoice(errors, locale, 'paymentMethod', form.paymentMethod, PAYMENT_METHODS);

  // Optional — only checked when the form still collects it.
  if (clean(form.characterCount)) {
    const count = Number(form.characterCount);
    if (!Number.isFinite(count) || count < MIN_CHARACTERS || count > MAX_CHARACTERS) {
      errors.push(orderFieldError(locale, 'characterCount', orderErrorMessage(locale, 'characterCount')));
    }
  }
  checkLength(errors, locale, 'usage', form.usage);
  checkLength(errors, locale, 'deadline', form.deadline);

  // Step 3 — brief
  if (!clean(form.characterDescription)) {
    errors.push(orderFieldError(locale, 'characterDescription', orderErrorMessage(locale, 'characterDescription')));
  }
  checkLength(errors, locale, 'characterDescription', form.characterDescription);
  checkLength(errors, locale, 'lore', form.lore);
  checkLength(errors, locale, 'design', form.design);
  checkLength(errors, locale, 'references', form.references);
  checkLength(errors, locale, 'notes', form.notes);
  errors.push(...validateOrderFiles(attachments, locale));

  // Step 4 — terms
  if (!termsAccepted) errors.push(orderFieldError(locale, 'terms', orderErrorMessage(locale, 'terms')));

  const missingByStep: OrderValidationResult['missingByStep'] = { 1: [], 2: [], 3: [], 4: [] };
  for (const err of errors) missingByStep[err.step].push(err);

  return {
    valid: errors.length === 0,
    errors,
    firstInvalidStep: errors[0]?.step ?? null,
    missingByStep,
  };
}
