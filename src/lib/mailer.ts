import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';
import { getSupabaseAdmin } from './supabase-admin';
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
  const supabase = getSupabaseAdmin();
  const transporter = createSmtpTransport();
  if (!transporter) {
    await supabase?.from('email_events').insert({ order_id: args.orderId || null, site: SITE_KEY, email_type: args.type, recipient: args.to, status: 'skipped', error_message: 'SMTP not configured' }).select().maybeSingle();
    return { ok: false, error: 'SMTP not configured' };
  }
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.ORDER_EMAIL_FROM || process.env.SMTP_USER,
      to: args.to, subject: args.subject, text: args.text, html: args.html,
    });
    await supabase?.from('email_events').upsert({ order_id: args.orderId || null, site: SITE_KEY, email_type: args.type, recipient: args.to, status: 'sent', provider_message_id: info.messageId || null, sent_at: new Date().toISOString() }, { onConflict: 'order_id,email_type,recipient' });
    return { ok: true, messageId: info.messageId };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'SMTP send failed';
    // Transport errors routinely name the host, port and user. They belong in
    // the server log and in email_events, never in an HTTP response body.
    console.error('[mailer] send failed', { type: args.type, error: message });
    await supabase?.from('email_events').insert({ order_id: args.orderId || null, site: SITE_KEY, email_type: args.type, recipient: args.to, status: 'failed', error_message: message });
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
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  try {
    await supabase.from('email_events').insert({
      order_id: args.orderId || null,
      site: SITE_KEY,
      email_type: args.type,
      recipient: args.recipient,
      status: args.status,
      provider_message_id: args.messageId || null,
      error_message: args.error || null,
      sent_at: args.status === 'sent' ? new Date().toISOString() : null,
    });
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
