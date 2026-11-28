import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';
import { dbConfigured, ensureSchema, sql } from './db';
import { SITE_KEY, SITE_URL, readSmtpConfig, smtpConfigured } from './server-env';

export { smtpConfigured };

/**
 * The one nodemailer transport in the codebase. `/api/order` used to build its
 * own with a different notion of "configured" and no `SMTP_SECURE` support.
 *
 * Returns `null` when SMTP is not configured — callers decide what that means.
 */
export function createSmtpTransport(): Transporter | null {
  const config = readSmtpConfig();
  if (!config) return null;
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
  });
}

export async function sendTransactionalEmail(args: { orderId?: string; type: string; to: string; subject: string; text: string; html?: string }) {
  const transporter = createSmtpTransport();
  if (!transporter) {
    await recordEmailEvent({ orderId: args.orderId, type: args.type, recipient: args.to, status: 'skipped', error: 'SMTP not configured' });
    return { ok: false, error: 'SMTP not configured' };
  }
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.ORDER_EMAIL_FROM || process.env.SMTP_USER,
      to: args.to, subject: args.subject, text: args.text, html: args.html,
    });
    await recordEmailEvent({ orderId: args.orderId, type: args.type, recipient: args.to, status: 'sent', messageId: info.messageId });
    return { ok: true, messageId: info.messageId };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'SMTP send failed';
    // Transport errors routinely name the host, port and user. They belong in
    // the server log and in email_events, never in an HTTP response body.
    console.error('[mailer] send failed', { type: args.type, error: message });
    await recordEmailEvent({ orderId: args.orderId, type: args.type, recipient: args.to, status: 'failed', error: message });
    return { ok: false, error: message };
  }
}

/** Records the outcome of a send that did not go through `sendTransactionalEmail`. */
export async function recordEmailEvent(args: {
  orderId?: string | null;
  type: string;
  recipient: string;
  status: 'sent' | 'failed' | 'skipped';
  messageId?: string | null;
  error?: string | null;
}) {
  if (!dbConfigured()) return;
  // Order ids are uuids; anything else (e.g. a public id) is stored as null.
  const orderId = args.orderId && /^[0-9a-f-]{36}$/i.test(args.orderId) ? args.orderId : null;
  try {
    await ensureSchema();
    await sql()`insert into email_events (order_id, site, email_type, recipient, status, provider_message_id, error_message, sent_at)
      values (${orderId}, ${SITE_KEY}, ${args.type}, ${args.recipient}, ${args.status}, ${args.messageId || null},
        ${args.error || null}, ${args.status === 'sent' ? new Date() : null})`;
  } catch (e) {
    // Bookkeeping must never be the reason a request fails.
    console.error('[mailer] email_events insert failed', e instanceof Error ? e.message : e);
  }
}

export function orderEmailText(publicId: string) {
  return `Order received. Public ID: ${publicId}
Manage: ${SITE_URL}/admin
`;
}
