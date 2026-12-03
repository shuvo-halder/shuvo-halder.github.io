'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '../../../components/admin/api';

export default function LoginForm({ next }: { next: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api('/api/admin/login', 'POST', { email: form.get('email'), password: form.get('password') });
      // Full load, so nothing cached from before the login is shown.
      window.location.assign(next);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="adm-login">
      <form onSubmit={onSubmit} className="adm-panel">
        <p className="adm-brand">shuvo@infra:~$ admin</p>
        <h1>Sign in</h1>
        <div className="adm-field">
          <label htmlFor="login-email">Email</label>
          <input id="login-email" name="email" type="email" required autoComplete="username" autoFocus />
        </div>
        <div className="adm-field">
          <label htmlFor="login-password">Password</label>
          <div className="adm-inline">
            <input
              id="login-password"
              name="password"
              type={show ? 'text' : 'password'}
              required
              autoComplete="current-password"
            />
            <button type="button" className="adm-btn" onClick={() => setShow(!show)}>
              {show ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>
        {error && (
          <p className="adm-alert is-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="adm-btn is-primary is-wide" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="adm-muted">
          <Link href="/">Back to the website</Link>
        </p>
      </form>
    </main>
  );
}
