import { z } from 'zod';
import { MAX_CHARACTERS, MIN_CHARACTERS } from '@/content/pricing';
import { DEFAULT_LOCALE, LOCALES, isLocale, type Locale } from '@/i18n/config';
import {
  ORDER_BACKGROUNDS,
  ORDER_CROPS,
  ORDER_STYLES,
  PAYMENT_METHODS,
  PREFERRED_CONTACTS,
  type OrderForm,
  type OrderRequestPayload,
  type OrderValidationError,
} from '@/types/order';
import {
  ORDER_LIMITS,
  invalidChoiceMessage,
  isValidEmail,
  orderErrorMessage,
  orderFieldError,
  tooLongMessage,
} from './orderValidation';

/**
 * Server-side payload parsing for `POST /api/order`.
 *
 * Every rule here is derived from `@/types/order` and `./orderValidation` — the
 * same constants the browser validates against, so there is no second rulebook.
 * This schema is the only thing between an untrusted request body and
 * `OrderForm`; the route no longer casts anything into a union by hand.
 */

/* -------------------------------------------------------------------------- */
/*  Legacy aliases                                                             */
/* -------------------------------------------------------------------------- */
// The pre-redesign form used different key and value names. They are mapped to
// the current vocabulary before validation so a stale cached bundle keeps
// working instead of failing validation on every submit.

const KEY_ALIASES: Record<string, string> = {
  contactPlatform: 'preferredContact',
  contactMethod: 'preferredContact',
  contactHandle: 'contactLink',
  contactValue: 'contactLink',
  description: 'characterDescription',
  brief: 'characterDescription',
};

const VALUE_ALIASES: Record<string, Record<string, string>> = {
  preferredContact: { twitter: 'X', ig: 'Instagram', mail: 'Email' },
  paymentMethod: { mandiri: 'Mandiri', 'bank mandiri': 'Mandiri', dana: 'DANA', paypal: 'PayPal' },
  type: { bustup: 'Bust Up', halfbody: 'Half Body', fullbody: 'Full Body' },
  background: { 'none/simple': 'Simple', 'none / simple': 'Simple', none: 'Simple' },
};

function str(v: unknown) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') return '';
  return String(v).trim();
}

/**
 * Case-insensitive match against the canonical vocabulary, falling back to the
 * alias table. Unrecognised input is passed through untouched so zod reports it
 * as an invalid choice instead of it silently becoming a valid one.
 */
function canonical(value: unknown, allowed: readonly string[], aliases: Record<string, string> = {}): string {
  const raw = str(value);
  if (!raw) return '';
  const lower = raw.toLowerCase();
  const direct = allowed.find((option) => option.toLowerCase() === lower);
  if (direct) return direct;
  return aliases[lower] ?? raw;
}

function bool(v: unknown) {
  if (typeof v === 'boolean') return v;
  return ['true', 'yes', 'on', '1', 'y'].includes(str(v).toLowerCase());
}

/** Shape handed to the schema: every key present, every value a trimmed scalar. */
export type OrderSchemaInput = {
  name: string;
  email: string;
  preferredContact: string;
  contactLink: string;
  paymentMethod: string;
  commissionStyle: string;
  type: string;
  background: string;
  characterCount: string;
  usage: string;
  deadline: string;
  characterDescription: string;
  lore: string;
  design: string;
  references: string;
  notes: string;
  language: Locale;
  source: string;
  tos: boolean;
  website: string;
};

/** Resolves key aliases and coerces every value to a trimmed scalar. */
export function normalizeRawOrder(raw: unknown): OrderSchemaInput {
  const source: Record<string, unknown> =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? { ...(raw as Record<string, unknown>) } : {};
  for (const [from, to] of Object.entries(KEY_ALIASES)) {
    if (source[to] === undefined && source[from] !== undefined) source[to] = source[from];
  }
  return {
    name: str(source.name),
    email: str(source.email),
    preferredContact: canonical(source.preferredContact, PREFERRED_CONTACTS, VALUE_ALIASES.preferredContact),
    contactLink: str(source.contactLink),
    paymentMethod: canonical(source.paymentMethod, PAYMENT_METHODS, VALUE_ALIASES.paymentMethod),
    commissionStyle: canonical(source.commissionStyle, ORDER_STYLES),
    type: canonical(source.type, ORDER_CROPS, VALUE_ALIASES.type),
    background: canonical(source.background, ORDER_BACKGROUNDS, VALUE_ALIASES.background),
    characterCount: str(source.characterCount),
    usage: str(source.usage),
    deadline: str(source.deadline),
    characterDescription: str(source.characterDescription),
    lore: str(source.lore),
    design: str(source.design),
    references: str(source.references),
    notes: str(source.notes),
    language: toLocale(source.language),
    // Informational only: a long tracking link must not reject an order.
    source: str(source.source).slice(0, ORDER_LIMITS.source),
    tos: bool(source.tos),
    website: str(source.website),
  };
}

/**
 * Compile-time drift guard: every documented request field must be one the
 * normalizer actually reads. Adding a key to `OrderRequestPayload` without
 * handling it here fails the build.
 */
type AssertExtends<A extends B, B> = [A, B];
export type OrderPayloadIsCovered = AssertExtends<keyof OrderRequestPayload, keyof OrderSchemaInput>;

/**
 * Coerces whatever arrived in `language` to a locale the site actually has.
 *
 * Validated with `isLocale()` from `src/i18n/config.ts` rather than a literal
 * list, so adding a locale there is picked up here for free. An unrecognised
 * value is not an error — it falls back to `DEFAULT_LOCALE`, because rejecting
 * an order over a bad language tag would be absurd.
 */
function toLocale(value: unknown): Locale {
  const candidate = str(value).toLowerCase();
  return isLocale(candidate) ? candidate : DEFAULT_LOCALE;
}

/** Reads the requested locale before the payload is known to be valid. */
export function localeFromRaw(raw: unknown): Locale {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>).language : undefined;
  return toLocale(value);
}

/**
 * Honeypot check, run on the raw body before validation so a bot that also
 * submits garbage gets the same silent fake success as one that does not.
 */
export function isHoneypotTripped(raw: unknown): boolean {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>).website : undefined;
  return str(value).length > 0;
}

/* -------------------------------------------------------------------------- */
/*  Schema                                                                     */
/* -------------------------------------------------------------------------- */

function optionalText(locale: Locale, field: keyof typeof ORDER_LIMITS) {
  return z.string().max(ORDER_LIMITS[field], tooLongMessage(locale, field, ORDER_LIMITS[field]));
}

function requiredText(locale: Locale, field: keyof typeof ORDER_LIMITS, errorKey: string) {
  return optionalText(locale, field).min(1, orderErrorMessage(locale, errorKey));
}

/** Required-then-enum, so "you left it blank" and "that is not an option" read differently. */
function choice<const T extends readonly [string, ...string[]]>(
  locale: Locale,
  field: string,
  values: T,
  errorKey: string,
) {
  return z
    .string()
    .min(1, orderErrorMessage(locale, errorKey))
    .pipe(z.enum(values, { message: invalidChoiceMessage(locale, field, values) }));
}

export function buildOrderSchema(locale: Locale) {
  return z
    .object({
      name: requiredText(locale, 'name', 'name'),
      email: optionalText(locale, 'email').refine((v) => v === '' || isValidEmail(v), {
        message: orderErrorMessage(locale, 'emailInvalid'),
      }),
      preferredContact: choice(locale, 'preferredContact', PREFERRED_CONTACTS, 'preferredContact'),
      contactLink: requiredText(locale, 'contactLink', 'contactLink'),
      paymentMethod: choice(locale, 'paymentMethod', PAYMENT_METHODS, 'paymentMethod'),
      commissionStyle: choice(locale, 'commissionStyle', ORDER_STYLES, 'commissionStyle'),
      type: choice(locale, 'type', ORDER_CROPS, 'type'),
      background: choice(locale, 'background', ORDER_BACKGROUNDS, 'background'),
      characterCount: z.string().refine(
        (v) => {
          if (!v) return true;
          const n = Number(v);
          return Number.isFinite(n) && n >= MIN_CHARACTERS && n <= MAX_CHARACTERS;
        },
        { message: orderErrorMessage(locale, 'characterCount') },
      ),
      usage: optionalText(locale, 'usage'),
      deadline: optionalText(locale, 'deadline'),
      characterDescription: requiredText(locale, 'characterDescription', 'characterDescription'),
      lore: optionalText(locale, 'lore'),
      design: optionalText(locale, 'design'),
      references: optionalText(locale, 'references'),
      notes: optionalText(locale, 'notes'),
      // Every locale the site ships, not a hardcoded pair — the UI submits
      // `jp` too. `normalizeRawOrder` has already coerced this to a valid
      // `Locale`, so this is a type-level restatement rather than a gate.
      language: z.custom<Locale>(isLocale, { message: invalidChoiceMessage(locale, 'language', LOCALES) }),
      source: optionalText(locale, 'source'),
      tos: z.literal(true, { message: orderErrorMessage(locale, 'terms') }),
      website: optionalText(locale, 'website'),
    })
    .superRefine((value, ctx) => {
      // Cross-field rule: an email-first client has to actually leave an email.
      if (value.preferredContact === 'Email' && !isValidEmail(value.email)) {
        ctx.addIssue({ code: 'custom', path: ['email'], message: orderErrorMessage(locale, 'emailRequired') });
      }
    })
    .transform(
      (value): OrderForm => ({
        name: value.name,
        email: value.email,
        preferredContact: value.preferredContact,
        contactLink: value.contactLink,
        paymentMethod: value.paymentMethod,
        commissionStyle: value.commissionStyle,
        type: value.type,
        background: value.background,
        characterDescription: value.characterDescription,
        references: value.references,
        notes: value.notes,
        language: value.language,
        source: value.source || 'website',
        tos: true,
        characterCount: String(
          value.characterCount ? Math.floor(Number(value.characterCount)) : MIN_CHARACTERS,
        ),
        usage: value.usage,
        deadline: value.deadline,
        lore: value.lore,
        design: value.design,
        // `website` is the honeypot and `estimate` is server-derived; neither is
        // carried over from the request.
      }),
    );
}

/** zod reports the honeypot field by its own name; the form knows it as `terms`. */
const ISSUE_FIELD_ALIASES: Record<string, string> = { tos: 'terms' };

export type OrderParseResult =
  | { ok: true; form: OrderForm }
  | { ok: false; errors: OrderValidationError[] };

/**
 * Validates an untrusted body into an `OrderForm`.
 *
 * Errors come back in exactly the shape `validateOrder()` produces on the
 * client, so the form renders both with one code path.
 */
export function parseOrderPayload(raw: unknown, locale: Locale = localeFromRaw(raw)): OrderParseResult {
  const parsed = buildOrderSchema(locale).safeParse(normalizeRawOrder(raw));
  if (parsed.success) return { ok: true, form: parsed.data };

  const seen = new Set<string>();
  const errors: OrderValidationError[] = [];
  for (const issue of parsed.error.issues) {
    const raw = String(issue.path[0] ?? 'form');
    const field = ISSUE_FIELD_ALIASES[raw] ?? raw;
    const key = `${field}:${issue.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    errors.push(orderFieldError(locale, field, issue.message));
  }
  if (!errors.length) {
    errors.push(orderFieldError(locale, 'form', orderErrorMessage(locale, 'incomplete')));
  }
  return { ok: false, errors };
}
