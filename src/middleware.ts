import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from '@/lib/adminSession';

/**
 * Gate for everything admin. Pages redirect to /admin/login; APIs answer 401.
 * `/api/orders` (order list with client names), the SMTP test and the password
 * reset used to be public; they are admin-only now. The public order form
 * posts to `/api/order`, which stays open, and so does the per-order lookup
 * `/api/orders/<publicId>` (it returns a restricted column set).
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const open = pathname === '/admin/login' || pathname === '/api/admin/login' || pathname === '/api/admin/session';
  if (open) return NextResponse.next();

  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (session) return NextResponse.next();

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/admin/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/admin/:path*', '/api/orders', '/api/auth/:path*'],
};
