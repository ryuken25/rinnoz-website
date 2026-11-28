import { NextResponse, type NextRequest } from 'next/server';
import { estimate } from '@/content/pricing';
import type { Locale } from '@/i18n/config';
import { createCmsOrder } from '@/lib/cms-orders';
import { getContent } from '@/lib/cms/store';
import { ratesFrom } from '@/lib/cms/types';
import { createSmtpTransport, recordEmailEvent } from '@/lib/mailer';
import { buildMailtoUrl, buildOrderEmailBody, buildOrderSubject, getOrderEmailTo } from '@/lib/mailto';
import { isHoneypotTripped, localeFromRaw, parseOrderPayload } from '@/lib/orderSchema';
import {
  MAX_JSON_PAYLOAD_BYTES,
  MAX_MULTIPART_BYTES,
  copyLocale,
  orderFieldError,
  validateOrderFiles,
} from '@/lib/orderValidation';
import { checkRateLimit, rateLimitKey } from '@/lib/rateLimit';
import { activeEmailProvider, orderEmailFrom, orderEmailTo } from '@/lib/server-env';
import type {
  OrderApiResponse,
  OrderAttachmentMeta,
  OrderEmailProvider,
  OrderErrorResponse,
  OrderEstimate,
  OrderResultMeta,
  OrderValidationError,
  OrderWarning,
} from '@/types/order';

/**
 * ============================================================================
 *  POST /api/order — order submission
 * ============================================================================
 *
 * This is the primary submit path. `mailto:` is a fallback the client offers
 * only when this endpoint says nothing durable happened.
 *
 * ---------------------------------------------------------------------------
 *  REQUEST
 * ---------------------------------------------------------------------------
 * Two encodings, same payload:
 *
 *   `Content-Type: application/json`
 *     body = `OrderRequestPayload` (see `src/types/order.ts`)
 *
 *   `Content-Type: multipart/form-data`
 *     part `payload`      = `OrderRequestPayload`, JSON-encoded string
 *     part `attachments`  = 0..5 files, repeated. png/jpeg/webp/gif/pdf,
 *                           8 MB each, 16 MB combined.
 *
 * Anything else -> 415.
 *
 * The client does NOT supply `subject`, `body` or `mailtoUrl`. Those keys are
 * ignored: the email is composed server-side from the validated payload. The
 * price estimate is likewise recomputed here and any client-sent value dropped.
 *
 * ---------------------------------------------------------------------------
 *  RESPONSE
 * ---------------------------------------------------------------------------
 * `res.ok` and the body's `ok` always agree. Branch on `res.ok`; use `status`
 * only to choose copy.
 *
 *   200 `sent`                   ok:true   email delivered.
 *                                          Check `order.persisted` — false means
 *                                          the DB write failed but the owner was
 *                                          still emailed.
 *   202 `stored`                 ok:true   order is in the database, email was
 *                                          not delivered. `fallback` is present.
 *   400 `invalid`                ok:false  `errors[]` + `firstInvalidStep`.
 *   413 `payload_too_large`      ok:false  body exceeded the size ceiling.
 *   415 `unsupported_media_type` ok:false  wrong Content-Type.
 *   429 `rate_limited`           ok:false  `retryAfterSeconds` + `Retry-After`.
 *   502 `email_failed`           ok:false  send failed AND nothing was stored.
 *                                          `fallback` is present.
 *   503 `no_email_provider`      ok:false  no provider configured AND nothing was
 *                                          stored. `fallback` is present.
 *   500 `error`                  ok:false  unexpected. Details are logged, not
 *                                          returned.
 *
 * `fallback` = `{ mailtoUrl, summary }`, present only when nothing durable
 * happened, so the UI can offer "send it yourself" without ever guessing.
 *
 * `estimate` = `{ usd, idrK, label }`, recomputed here from `@/content/pricing`.
 * **`idrK` is thousands of rupiah** — `270` means IDR 270,000. Render `label`
 * (`"$60 / IDR 270k+"`) unless you have a reason not to.
 *
 * `message` is localized to the payload's `language`, which accepts every
 * locale in `src/i18n/config.ts` (`id` / `en` / `jp`). Copy itself is written
 * in `id` and `en`; `jp` resolves to the fallback locale. The three failures
 * that happen before the body is parsed — 413, 415, 429 — cannot know the
 * requested language and always answer in the default locale, so the UI should
 * key its own copy off `status` rather than printing `message` for those.
 *
 * The full response union is `OrderApiResponse` in `src/types/order.ts`.
 * `message` is a safe, localized one-liner; the UI may ignore it and key its
 * own copy off `status`.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** 5 submissions per minute per IP. See `rateLimit.ts` for what this does NOT cover. */
const ORDER_RATE_LIMIT = { limit: 5, windowMs: 60_000 };

const MESSAGES = {
  id: {
    sent: 'Pesanan terkirim. RinnOZ akan menghubungi kamu lewat kontak yang kamu isi.',
    stored: 'Pesanan sudah tersimpan, tapi email notifikasi gagal terkirim. Kamu bisa kirim ringkasannya manual sebagai cadangan.',
    invalid: 'Ada isian yang perlu diperbaiki.',
    rate_limited: 'Terlalu banyak pengiriman. Tunggu sebentar lalu coba lagi.',
    payload_too_large: 'Data yang dikirim terlalu besar.',
    unsupported_media_type: 'Format pengiriman tidak didukung.',
    no_email_provider: 'Pengiriman email otomatis belum aktif. Silakan kirim ringkasan pesanan lewat aplikasi email kamu.',
    email_failed: 'Email otomatis gagal terkirim. Silakan kirim ringkasan pesanan lewat aplikasi email kamu.',
    error: 'Terjadi kendala di server. Coba lagi sebentar lagi.',
  },
  en: {
    sent: 'Order sent. RinnOZ will reach out through the contact you provided.',
    stored: 'Your order is saved, but the notification email failed. You can send the summary manually as a backup.',
    invalid: 'Some fields need fixing.',
    rate_limited: 'Too many submissions. Wait a moment and try again.',
    payload_too_large: 'That request was too large.',
    unsupported_media_type: 'Unsupported request format.',
    no_email_provider: 'Automatic email is not configured. Please send the order summary from your email app.',
    email_failed: 'The automatic email failed to send. Please send the order summary from your email app.',
    error: 'Something went wrong on our side. Please try again.',
  },
} as const;

type MessageKey = keyof typeof MESSAGES.en;

/**
 * Response copy exists in `id` and `en`. `copyLocale()` maps every other site
 * locale (currently `jp`) onto the fallback, so this can never return
 * `undefined` and leak the string "undefined" into a user-facing message.
 */
function msg(locale: Locale, key: MessageKey) {
  return MESSAGES[copyLocale(locale)][key];
}

function reply(body: OrderApiResponse, status: number, headers?: Record<string, string>) {
  return NextResponse.json(body, { status, headers });
}

function invalid(locale: Locale, errors: OrderValidationError[]) {
  return reply(
    {
      ok: false,
      status: 'invalid',
      message: msg(locale, 'invalid'),
      errors,
      firstInvalidStep: errors[0]?.step ?? null,
    },
    400,
  );
}

function simpleError(locale: Locale, status: OrderErrorResponse['status']) {
  return reply({ ok: false, status, message: msg(locale, status) }, status === 'payload_too_large' ? 413 : status === 'unsupported_media_type' ? 415 : 500);
}

function byteLength(value: string) {
  return Buffer.byteLength(value, 'utf8');
}

function isFilledFile(item: FormDataEntryValue): item is File {
  return typeof File !== 'undefined' && item instanceof File && item.size > 0;
}

function toAttachmentMeta(files: File[]): OrderAttachmentMeta[] {
  return files.map((file) => ({ name: file.name, size: file.size, type: file.type }));
}

function packageSlug(style: string, crop: string) {
  return `${style}-${crop}`.toLowerCase().replace(/\s+/g, '-');
}

type PreparedAttachment = { filename: string; content: Buffer; contentType: string };

async function prepareAttachments(files: File[]): Promise<PreparedAttachment[]> {
  return Promise.all(
    files.map(async (file) => ({
      filename: file.name,
      content: Buffer.from(await file.arrayBuffer()),
      contentType: file.type || 'application/octet-stream',
    })),
  );
}

type SendArgs = {
  from: string;
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
  attachments: PreparedAttachment[];
};

async function sendWithResend(args: SendArgs) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: args.from,
      to: args.to,
      subject: args.subject,
      text: args.text,
      reply_to: args.replyTo || undefined,
      attachments: args.attachments.length
        ? args.attachments.map((file) => ({
            filename: file.filename,
            content: file.content.toString('base64'),
            content_type: file.contentType,
          }))
        : undefined,
    }),
  });
  if (!response.ok) throw new Error(`Resend responded ${response.status}: ${await response.text()}`);
  return response.headers.get('x-resend-id');
}

async function sendWithSmtp(args: SendArgs) {
  const transporter = createSmtpTransport();
  if (!transporter) throw new Error('SMTP transport unavailable');
  const info = await transporter.sendMail({
    from: args.from,
    to: args.to,
    subject: args.subject,
    text: args.text,
    replyTo: args.replyTo || undefined,
    attachments: args.attachments.length ? args.attachments : undefined,
  });
  return info.messageId ?? null;
}

export async function POST(req: NextRequest) {
  let locale: Locale = 'id';
  try {
    const limit = checkRateLimit(rateLimitKey('order', req), ORDER_RATE_LIMIT);
    if (!limit.ok) {
      return reply(
        {
          ok: false,
          status: 'rate_limited',
          message: msg(locale, 'rate_limited'),
          retryAfterSeconds: limit.retryAfterSeconds,
        },
        429,
        { 'Retry-After': String(limit.retryAfterSeconds) },
      );
    }

    const contentType = (req.headers.get('content-type') || '').toLowerCase();
    const isMultipart = contentType.includes('multipart/form-data');
    const isJson = contentType.includes('application/json');
    if (!isMultipart && !isJson) return simpleError(locale, 'unsupported_media_type');

    // Reject oversized bodies before buffering them. Note that on Vercel the
    // platform caps a serverless request body at ~4.5 MB, which is stricter
    // than MAX_MULTIPART_BYTES — large attachment sets fail at the edge and
    // never reach this handler.
    const declared = Number(req.headers.get('content-length') || '0');
    const ceiling = isMultipart ? MAX_MULTIPART_BYTES : MAX_JSON_PAYLOAD_BYTES;
    if (Number.isFinite(declared) && declared > ceiling) return simpleError(locale, 'payload_too_large');

    let raw: unknown;
    let files: File[] = [];
    try {
      if (isMultipart) {
        const formData = await req.formData();
        const payloadRaw = String(formData.get('payload') ?? '{}');
        if (byteLength(payloadRaw) > MAX_JSON_PAYLOAD_BYTES) return simpleError(locale, 'payload_too_large');
        raw = JSON.parse(payloadRaw);
        files = formData.getAll('attachments').filter(isFilledFile);
      } else {
        const text = await req.text();
        if (byteLength(text) > MAX_JSON_PAYLOAD_BYTES) return simpleError(locale, 'payload_too_large');
        raw = JSON.parse(text);
      }
    } catch (e) {
      console.error('[order] unreadable request body', e instanceof Error ? e.message : e);
      return invalid(locale, [orderFieldError(locale, 'form', msg(locale, 'invalid'))]);
    }

    locale = localeFromRaw(raw);

    // Honeypot: answer exactly like a success so a bot learns nothing, but do
    // no work. Checked before validation so malformed bot submissions get the
    // same treatment as well-formed ones.
    if (isHoneypotTripped(raw)) {
      return reply(
        {
          ok: true,
          status: 'sent',
          message: msg(locale, 'sent'),
          order: { persisted: false, publicId: null },
          email: { delivered: true, provider: null },
          estimate: estimate('Chibi', 'Headshot', 1, 'Simple'),
          warnings: [],
        },
        200,
      );
    }

    const attachmentMeta = toAttachmentMeta(files);
    const fileErrors = validateOrderFiles(attachmentMeta, locale);
    if (fileErrors.length) return invalid(locale, fileErrors);

    const parsed = parseOrderPayload(raw, locale);
    if (!parsed.ok) return invalid(locale, parsed.errors);
    const form = parsed.form;

    // Recomputed from the validated payload with the price list the admin
    // published (falls back to the bundled rates if the CMS is unreachable).
    // The client's own number, if any, was dropped by the schema transform.
    const { content } = await getContent();
    const quote: OrderEstimate = estimate(
      form.commissionStyle,
      form.type,
      Number(form.characterCount ?? 1),
      form.background,
      ratesFrom(content.pricing),
    );
    form.estimate = quote;

    /* ---------------------------------------------------------------- */
    /*  Persist first, then notify                                       */
    /* ---------------------------------------------------------------- */
    let persisted = false;
    let publicId: string | null = null;
    let orderId: string | null = null;

    const cms = await createCmsOrder({
      ...form,
      contact: form.contactLink,
      brief: form.characterDescription || form.notes || form.lore,
      package_slug: packageSlug(form.commissionStyle, form.type),
      source: form.source,
    });

    if (!cms.ok) {
      // A DB outage used to be invisible: the result only decorated the
      // response while the client saw an unqualified success.
      console.error('[order] createCmsOrder failed — order not stored', { error: cms.error });
    } else if ('order' in cms && cms.order) {
      persisted = true;
      publicId = cms.order.public_id;
      orderId = cms.order.id;
    } else {
      console.warn('[order] order not persisted', { reason: 'reason' in cms ? cms.reason : 'unknown' });
    }

    const to = orderEmailTo() || getOrderEmailTo();
    const from = orderEmailFrom() || 'commissions@rinnoz.vercel.app';
    const subject = buildOrderSubject(form, form.language);
    const text = buildOrderEmailBody(form, quote.label, form.language, attachmentMeta);
    const replyTo = form.email || undefined;

    const meta = (delivered: boolean, provider: OrderEmailProvider | null): OrderResultMeta => {
      const warnings: OrderWarning[] = [];
      if (!persisted) warnings.push('order_not_persisted');
      if (!delivered) warnings.push('email_not_delivered');
      return { order: { persisted, publicId }, email: { delivered, provider }, estimate: quote, warnings };
    };
    const fallback = () => ({ mailtoUrl: buildMailtoUrl(to, subject, text), summary: text });

    const provider = activeEmailProvider();
    if (!provider) {
      console.warn('[order] no email provider configured', { persisted, publicId });
      await recordEmailEvent({ orderId, type: 'order_created_creator', recipient: to, status: 'skipped', error: 'No email provider configured' });
      return persisted
        ? reply({ ok: true, status: 'stored', message: msg(locale, 'stored'), ...meta(false, null), fallback: fallback() }, 202)
        : reply({ ok: false, status: 'no_email_provider', message: msg(locale, 'no_email_provider'), ...meta(false, null), fallback: fallback() }, 503);
    }

    try {
      const attachments = await prepareAttachments(files);
      const args: SendArgs = { from, to, subject, text, replyTo, attachments };
      const messageId = provider === 'resend' ? await sendWithResend(args) : await sendWithSmtp(args);
      await recordEmailEvent({ orderId, type: 'order_created_creator', recipient: to, status: 'sent', messageId });
      return reply({ ok: true, status: 'sent', message: msg(locale, 'sent'), ...meta(true, provider) }, 200);
    } catch (e) {
      // Provider errors habitually quote the host, port and username. Log them
      // in full; return nothing but a safe message.
      const detail = e instanceof Error ? e.message : String(e);
      console.error('[order] email send failed', { provider, persisted, publicId, error: detail });
      await recordEmailEvent({ orderId, type: 'order_created_creator', recipient: to, status: 'failed', error: detail });
      return persisted
        ? reply({ ok: true, status: 'stored', message: msg(locale, 'stored'), ...meta(false, provider), fallback: fallback() }, 202)
        : reply({ ok: false, status: 'email_failed', message: msg(locale, 'email_failed'), ...meta(false, provider), fallback: fallback() }, 502);
    }
  } catch (e) {
    console.error('[order] unhandled failure', e instanceof Error ? e.stack || e.message : e);
    return simpleError(locale, 'error');
  }
}
