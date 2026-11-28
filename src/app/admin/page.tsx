import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { currentAdmin } from '@/lib/adminAuth';
import { listCmsOrders } from '@/lib/cms-orders';
import { envPresence } from '@/lib/server-env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Admin · RinnOZ', robots: { index: false, follow: false } };

/**
 * `middleware.ts` already redirects anonymous visitors; the check here is the
 * second lock, so the page never renders order data if the matcher changes.
 */
export default async function AdminPage() {
  if (!(await currentAdmin())) redirect('/admin/login');
  const orders = await listCmsOrders();
  return <AdminDashboard orders={orders.orders} ordersError={orders.ok ? undefined : orders.error} health={envPresence()} />;
}
