// Frame of the admin panel: side menu on desktop, a drawer on phones.
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { EDITABLE, LISTS } from '../../lib/admin-config';

const MAIN = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/messages', label: 'Messages' },
];
const SINGLE = EDITABLE.filter((c) => c.singleton).map((c) => ({ href: `/admin/${c.key}`, label: c.label }));
const CONTENT = LISTS.map((c) => ({ href: `/admin/${c.key}`, label: c.label }));
const TOOLS = [
  { href: '/admin/media', label: 'Files' },
  { href: '/admin/account', label: 'Account' },
];

export default function AdminShell({
  email,
  unread,
  children,
}: {
  email: string;
  unread: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  function toggleTheme() {
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    if (light) document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', 'light');
    try {
      localStorage.setItem('portfolio-theme', light ? 'dark' : 'light');
    } catch {
      /* storage unavailable */
    }
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => null);
    window.location.assign('/admin/login');
  }

  const group = (title: string, links: { href: string; label: string }[]) => (
    <div className="adm-nav-group">
      {title && <p>{title}</p>}
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={pathname === l.href ? 'page' : undefined}>
          {l.label}
          {l.href === '/admin/messages' && unread > 0 && <span className="adm-badge">{unread}</span>}
        </Link>
      ))}
    </div>
  );

  return (
    <div className="adm-frame">
      <header className="adm-top">
        <button
          type="button"
          className="adm-btn"
          aria-expanded={open}
          aria-controls="adm-side"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
        <Link href="/admin" className="adm-brand">
          shuvo@infra:~$ admin
        </Link>
      </header>
      {open && <button type="button" className="adm-shade" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <aside id="adm-side" className={`adm-side${open ? ' is-open' : ''}`}>
        <Link href="/admin" className="adm-brand">
          shuvo@infra:~$ admin
        </Link>
        <nav aria-label="Admin">
          {group('', MAIN)}
          {group('Website', SINGLE)}
          {group('Content', CONTENT)}
          {group('Tools', TOOLS)}
        </nav>
        <div className="adm-side-foot">
          <span className="adm-muted">{email}</span>
          <a href="/" target="_blank" rel="noopener noreferrer" className="adm-btn">
            View website
          </a>
          <button type="button" className="adm-btn" onClick={toggleTheme}>
            Light / dark
          </button>
          <button type="button" className="adm-btn" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
