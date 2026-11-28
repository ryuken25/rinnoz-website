import type { Locale } from '@/i18n/config';
import type { OrderAttachmentMeta, OrderFormDraft } from '@/types/order';
import { formatFileSize } from './formatFileSize';
import { copyLocale } from './orderValidation';

/**
 * Email composition for orders.
 *
 * `POST /api/order` is the primary submit path; everything here is the manual
 * escape hatch used when no email provider is configured or a send fails, plus
 * the client-side preview of what the owner will receive.
 *
 * The server builds the subject and body with these same functions from its own
 * validated payload. It never accepts a pre-built subject, body or mailto URL
 * from the client — doing so let anyone dictate the contents of mail arriving
 * in the owner's inbox.
 *
 * The template below is deliberately self-contained instead of reading
 * `src/i18n/dictionaries.ts`. That dictionary is UI copy: its lookups fall back
 * to the raw key when a branch is renamed, which turns the owner's order email
 * into a list of identifiers with no error anywhere. This copy is email copy and
 * lives with the code that sends it.
 *
 * This module is client-safe: no `server-only`, no env reads.
 */

const ORDER_EMAIL_TO = 'takayuki.rinnozuki@gmail.com';

const MAIL_COPY = {
  id: {
    subject: 'Pesanan Komisi | RinnOZ | {style} {type} | {name}',
    hello: 'Halo RinnOZ,',
    intro: 'Saya ingin memesan komisi. Berikut detailnya:',
    client: 'KLIEN',
    commission: 'KOMISI',
    details: 'DETAIL',
    references: 'REFERENSI',
    notes: 'CATATAN TAMBAHAN',
    estimate: 'ESTIMASI',
    name: 'Nama / Handle',
    preferredContact: 'Kontak Utama',
    contactLink: 'Username / Link Kontak',
    email: 'Email',
    style: 'Style',
    type: 'Tipe / Crop',
    characterCount: 'Jumlah Karakter',
    background: 'Background',
    usage: 'Penggunaan',
    paymentMethod: 'Metode Pembayaran',
    deadline: 'Deadline / Rush',
    characterDescription: 'Deskripsi Karakter',
    lore: 'Personality / Lore / Cerita',
    design: 'Design / Aksesori',
    referenceLinks: 'Link Referensi',
    attachedFiles: 'File Terlampir',
    estimatedBase: 'Estimasi Dasar',
    finalPrice: 'Harga final dikonfirmasi RinnOZ setelah mengecek referensi dan kompleksitas.',
    thanks: 'Terima kasih!',
    notProvided: 'Tidak diisi',
  },
  en: {
    subject: 'Commission Order | RinnOZ | {style} {type} | {name}',
    hello: 'Hello RinnOZ,',
    intro: 'I would like to order a commission. Here are the details:',
    client: 'CLIENT',
    commission: 'COMMISSION',
    details: 'DETAILS',
    references: 'REFERENCES',
    notes: 'ADDITIONAL NOTES',
    estimate: 'ESTIMATE',
    name: 'Name / Handle',
    preferredContact: 'Preferred Contact',
    contactLink: 'Contact Username / Link',
    email: 'Email',
    style: 'Style',
    type: 'Type / Crop',
    characterCount: 'Character Count',
    background: 'Background',
    usage: 'Usage',
    paymentMethod: 'Payment Method',
    deadline: 'Deadline / Rush',
    characterDescription: 'Character Description',
    lore: 'Personality / Lore / Story',
    design: 'Design / Accessories',
    referenceLinks: 'Reference Links',
    attachedFiles: 'Attached Files',
    estimatedBase: 'Estimated Base',
    finalPrice: 'Final price is confirmed by RinnOZ after reviewing references and complexity.',
    thanks: 'Thank you!',
    notProvided: 'Not provided',
  },
} as const;

type MailKey = keyof typeof MAIL_COPY.en;

function clean(v: unknown) {
  return String(v ?? '').trim();
}

/** `jp` has no order-email copy; `copyLocale()` resolves it to the fallback locale. */
function mailT(locale: Locale, key: MailKey, params?: Record<string, string | number>) {
  const value: string = MAIL_COPY[copyLocale(locale)][key];
  if (!params) return value;
  return value.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? `{${k}}`));
}

export function buildOrderSubject(form: OrderFormDraft, locale: Locale = form.language || 'id') {
  const name = clean(form.name) || 'Client';
  const style = clean(form.commissionStyle) || 'Commission';
  const type = clean(form.type) || 'Artwork';
  return mailT(locale, 'subject', { style, type, name });
}

/**
 * Plain-text order summary.
 *
 * `estimateLabel` is passed in rather than derived here so the caller decides
 * where the number came from — the server always recomputes it with `estimate()`
 * from `@/content/pricing` instead of trusting the request.
 *
 * Optional sections are omitted when empty rather than printed as "not
 * provided", so the redesigned (shorter) form does not produce an email that is
 * mostly filler.
 */
export function buildOrderEmailBody(
  form: OrderFormDraft,
  estimateLabel = '',
  locale: Locale = form.language || 'id',
  attachments: OrderAttachmentMeta[] = [],
) {
  const np = mailT(locale, 'notProvided');
  const lines: string[] = [
    mailT(locale, 'hello'),
    '',
    mailT(locale, 'intro'),
    '',
    mailT(locale, 'client'),
    `${mailT(locale, 'name')}: ${clean(form.name) || np}`,
    `${mailT(locale, 'preferredContact')}: ${clean(form.preferredContact) || np}`,
    `${mailT(locale, 'contactLink')}: ${clean(form.contactLink) || np}`,
  ];
  if (clean(form.email)) lines.push(`${mailT(locale, 'email')}: ${clean(form.email)}`);

  lines.push(
    '',
    mailT(locale, 'commission'),
    `${mailT(locale, 'style')}: ${clean(form.commissionStyle) || np}`,
    `${mailT(locale, 'type')}: ${clean(form.type) || np}`,
    `${mailT(locale, 'characterCount')}: ${clean(form.characterCount) || '1'}`,
    `${mailT(locale, 'background')}: ${clean(form.background) || np}`,
    `${mailT(locale, 'paymentMethod')}: ${clean(form.paymentMethod) || np}`,
  );
  if (clean(form.usage)) lines.push(`${mailT(locale, 'usage')}: ${clean(form.usage)}`);
  if (clean(form.deadline)) lines.push(`${mailT(locale, 'deadline')}: ${clean(form.deadline)}`);

  lines.push('', mailT(locale, 'details'), `${mailT(locale, 'characterDescription')}:`, clean(form.characterDescription) || np);
  if (clean(form.lore)) lines.push('', `${mailT(locale, 'lore')}:`, clean(form.lore));
  if (clean(form.design)) lines.push('', `${mailT(locale, 'design')}:`, clean(form.design));

  if (clean(form.references) || attachments.length) {
    lines.push('', mailT(locale, 'references'));
    if (clean(form.references)) lines.push(`${mailT(locale, 'referenceLinks')}:`, clean(form.references));
    if (attachments.length) {
      lines.push(
        `${mailT(locale, 'attachedFiles')}:`,
        ...attachments.map((file) => `- ${clean(file.name) || 'file'} (${formatFileSize(file.size)})`),
      );
    }
  }

  if (clean(form.notes)) lines.push('', mailT(locale, 'notes'), clean(form.notes));

  lines.push(
    '',
    mailT(locale, 'estimate'),
    `${mailT(locale, 'estimatedBase')}: ${clean(estimateLabel) || np}`,
    mailT(locale, 'finalPrice'),
    '',
    mailT(locale, 'thanks'),
  );

  return lines.join('\n');
}

/**
 * A `mailto:` URL for the manual fallback.
 *
 * Long bodies make long URLs, and some mail clients truncate past ~2000
 * characters. Acceptable for a fallback, and one more reason not to treat this
 * as the primary submit path.
 */
export function buildMailtoUrl(to = ORDER_EMAIL_TO, subject = '', body = '') {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Default inbox, used when `ORDER_EMAIL_TO` is unset. Client-safe constant. */
export function getOrderEmailTo() {
  return ORDER_EMAIL_TO;
}
