import { NextResponse } from 'next/server';
import { adminConfigured, checkCredentials } from '@/lib/adminAuth';
import { createSession, SESSION_COOKIE, SESSION_TTL_SECONDS } from '@/lib/adminSession';
import { checkRateLimit, rateLimitKey } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const LIMIT = { limit: 8, windowMs: 10 * 60_000 };

export async function POST(req: Request) {
  if (!adminConfigured()) {
    return NextResponse.json({ ok: false, error: 'Login admin belum dikonfigurasi di server.' }, { status: 503 });
  }
  const limit = checkRateLimit(rateLimitKey('admin:login', req), LIMIT);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'Terlalu banyak percobaan. Coba lagi nanti.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Bad request' }, { status: 400 });
  }
  const username = typeof body.username === 'string' ? body.username.slice(0, 100) : '';
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';

  if (!(await checkCredentials(username, password))) {
    return NextResponse.json({ ok: false, error: 'Username atau password salah.' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSession(username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
