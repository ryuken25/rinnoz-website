import type { Metadata } from 'next';
import { LoginForm } from '@/components/admin/LoginForm';

export const metadata: Metadata = { title: 'Masuk admin · RinnOZ', robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-[100svh] place-items-center px-5 py-16">
      <LoginForm />
    </main>
  );
}
