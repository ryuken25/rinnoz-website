import { NextResponse } from 'next/server';
import { currentAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

/** Lets the public page show the admin bar without making the page dynamic. */
export async function GET() {
  const admin = await currentAdmin();
  return NextResponse.json({ admin: Boolean(admin) }, { headers: { 'Cache-Control': 'private, no-store' } });
}
