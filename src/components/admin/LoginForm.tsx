'use client';

import { useState } from 'react';

export function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        window.location.href = '/admin';
        return;
      }
      setError(data.error ?? 'Gagal masuk.');
    } catch {
      setError('Koneksi gagal. Coba lagi.');
    }
    setBusy(false);
  };

  const input =
    'w-full rounded-[10px] border-[1.5px] border-border bg-inputbg px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-faint2 focus:border-accent';

  return (
    <form onSubmit={submit} className="grimoire w-full max-w-[380px] px-6 py-8 sm:px-8">
      <p className="ornament">Ruang kerja</p>
      <h1 className="h-display mt-2 text-[40px] text-ink">Masuk admin</h1>
      <p className="mt-1 text-[13.5px] text-muted">Khusus Rinn. Tamu bisa balik ke <a href="/" className="text-accent2 underline">halaman utama</a>.</p>

      <label className="mt-6 block text-[13px] font-semibold text-muted">
        Username
        <input className={`${input} mt-1.5`} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
      </label>
      <label className="mt-4 block text-[13px] font-semibold text-muted">
        Password
        <input className={`${input} mt-1.5`} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </label>

      {error ? (
        <p role="alert" className="mt-4 rounded-[10px] bg-notebg px-3.5 py-2.5 text-[13px] text-ink">
          {error}
        </p>
      ) : null}

      <button type="submit" disabled={busy} className="btn-spell mt-6 w-full text-[14.5px] disabled:opacity-70">
        {busy ? 'Masuk…' : 'Masuk'}
      </button>
    </form>
  );
}
