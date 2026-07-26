import { NextResponse } from 'next/server';
import { createCmsOrder, listCmsOrders } from '@/lib/cms-orders';
import { sendTransactionalEmail, orderEmailText } from '@/lib/mailer';
import { checkRateLimit, rateLimitKey } from '@/lib/rateLimit';
import { ADMIN_EMAIL } from '@/lib/server-env';

/**
 * Raw CMS order intake, kept for tooling and the admin surface. The public form
 * submits to `/api/order`, which validates a payload before it reaches here.
 *
 * Both handlers are unauthenticated; the rate limit below is a speed bump, not
 * access control (see `src/lib/rateLimit.ts`).
 */

const WRITE_RATE_LIMIT = { limit: 10, windowMs: 60_000 };
const READ_RATE_LIMIT = { limit: 30, windowMs: 60_000 };

export async function GET(req: Request) {
  const limit = checkRateLimit(rateLimitKey('orders:get', req), READ_RATE_LIMIT);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests.', orders: [] },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }
  const data = await listCmsOrders();
  if (!data.ok) {
    console.error('[orders] list failed', { error: data.error });
    return NextResponse.json({ ok: false, error: 'Could not load orders.', orders: [] }, { status: 503 });
  }
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const limit = checkRateLimit(rateLimitKey('orders:post', req), WRITE_RATE_LIMIT);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'Too many submissions. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  const payload = await req.json().catch(() => null);
  if (!payload || payload.website || payload.trap) return NextResponse.json({ ok: true });

  const result = await createCmsOrder(payload);
  if (!result.ok) {
    // `createCmsOrder` surfaces Postgres messages; those stay in the log.
    console.error('[orders] create failed', { error: result.error });
    return NextResponse.json({ ok: false, error: 'Could not save this order.' }, { status: 400 });
  }

  if (result.persisted && result.order) {
    const text = orderEmailText(result.order.public_id);
    if (ADMIN_EMAIL) {
      await sendTransactionalEmail({
        orderId: result.order.id,
        type: 'order_created_creator',
        to: ADMIN_EMAIL,
        subject: `New order — ${result.order.public_id}`,
        text,
      });
    }
  }
  return NextResponse.json(result, { status: result.persisted ? 201 : 202 });
}
