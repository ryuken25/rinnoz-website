'use client';

import { useEffect, useState } from 'react';

/**
 * Thin strip shown above the navbar while the admin is logged in, so the
 * public page itself stays static and cacheable: it asks `/api/admin/session`
 * after load instead of reading the cookie on the server.
 *
 * It renders inside the navbar's `[data-site-navbar]` element on purpose, so
 * `useNavHeight` measures it and every anchor offset still lands right.
 */
export function AdminBar() {
  const [admin, setAdmin] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/api/admin/session', { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : { admin: false }))
      .then((d: { admin?: boolean }) => alive && setAdmin(Boolean(d.admin)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!admin) return null;

  const logout = async () => {
    setBusy(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
    } finally {
      window.location.reload();
    }
  };

  return (
    <div className="border-b border-border bg-[#120c1f] text-[12.5px] text-white/80">
      <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-1.5 sm:px-6 lg:px-10">
        <span className="flex items-center gap-2 font-semibold text-[#f2c86b]">
          <span aria-hidden="true">☾</span>
          Mode admin
        </span>
        <span className="hidden text-white/50 sm:inline">Kamu lihat situs persis seperti tamu, plus bar ini.</span>
        <span className="ml-auto flex items-center gap-1.5">
          <a href="/admin" className="rounded-full bg-white/10 px-3 py-1 font-semibold text-white transition hover:bg-white/20">
            Dashboard
          </a>
          <button
            type="button"
            onClick={logout}
            disabled={busy}
            className="rounded-[3px] px-3 py-1 font-semibold text-white/75 transition hover:bg-white/10 hover:text-white disabled:opacity-60"
          >
            {busy ? 'Keluar…' : 'Logout'}
          </button>
        </span>
      </div>
    </div>
  );
}
