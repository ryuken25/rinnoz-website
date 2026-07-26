import 'server-only';

export const SITE_KEY = 'rinnoz';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://rinnoz.vercel.app';
export const ADMIN_EMAIL = process.env.ADMIN_EMAIL || process.env.CREATOR_NOTIFICATION_EMAIL || '';

function env(name: string) {
  return (process.env[name] ?? '').trim();
}

/**
 * Reads a boolean-ish env var. Returns `null` when unset or unrecognised, so a
 * caller can tell "not configured" apart from an explicit `false`.
 */
export function envFlag(name: string): boolean | null {
  const value = env(name).toLowerCase();
  if (!value) return null;
  if (['true', '1', 'yes', 'y', 'on'].includes(value)) return true;
  if (['false', '0', 'no', 'n', 'off'].includes(value)) return false;
  return null;
}

export type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  auth: { user: string; pass: string };
};

/**
 * The single SMTP config reader. `mailer.ts` and `/api/order` both go through
 * it — they used to disagree on what "configured" meant (`SMTP_HOST` alone vs.
 * host + user + pass) and only one of them honoured `SMTP_SECURE`.
 *
 * Returns `null` when SMTP is not usable, so "configured" is exactly "this
 * returns a config" and the two cannot drift apart again.
 *
 * Never log the return value — it carries `auth.pass`.
 */
export function readSmtpConfig(): SmtpConfig | null {
  const host = env('SMTP_HOST');
  const user = env('SMTP_USER');
  const pass = process.env.SMTP_PASS ?? '';
  if (!host || !user || !pass) return null;

  const rawPort = Number(env('SMTP_PORT'));
  const port = Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 587;
  // Implicit TLS is port 465 by convention; SMTP_SECURE overrides when set.
  const secure = envFlag('SMTP_SECURE') ?? port === 465;

  return { host, port, secure, auth: { user, pass } };
}

export function smtpConfigured() {
  return readSmtpConfig() !== null;
}

export type EmailProvider = 'resend' | 'smtp';

/** Resend wins when both are present, matching the order route's send path. */
export function activeEmailProvider(): EmailProvider | null {
  if (env('RESEND_API_KEY')) return 'resend';
  return smtpConfigured() ? 'smtp' : null;
}

export function orderEmailTo() {
  return env('ORDER_EMAIL_TO');
}

export function orderEmailFrom() {
  return env('ORDER_EMAIL_FROM') || env('SMTP_FROM') || env('SMTP_USER');
}

export function envPresence() {
  const supabaseUrl = Boolean(process.env.SUPABASE_URL);
  const supabaseAnon = Boolean(process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY);
  const supabaseSecret = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY);
  return {
    supabaseUrl,
    supabaseAnon,
    supabaseSecret,
    smtp: smtpConfigured(),
    resend: Boolean(env('RESEND_API_KEY')),
    adminEmail: Boolean(ADMIN_EMAIL),
  };
}
