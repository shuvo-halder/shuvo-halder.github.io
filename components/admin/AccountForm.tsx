'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from './api';

export default function AccountForm({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    setError('');
    setNotice('');
    if (form.get('newPassword') !== form.get('repeat')) {
      setError('The two new passwords are not the same.');
      return;
    }
    setBusy(true);
    try {
      await api('/api/admin/account', 'PUT', {
        email: form.get('email'),
        currentPassword: form.get('currentPassword'),
        newPassword: form.get('newPassword'),
      });
      for (const name of ['currentPassword', 'newPassword', 'repeat']) {
        (el.elements.namedItem(name) as HTMLInputElement).value = '';
      }
      setNotice('Saved. Other devices are logged out.');
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <h1>Account</h1>
      <form onSubmit={save} className="adm-panel adm-narrow">
        <div className="adm-field">
          <label htmlFor="a-email">Email</label>
          <input id="a-email" name="email" type="email" required defaultValue={email} autoComplete="username" />
        </div>
        <div className="adm-field">
          <label htmlFor="a-new">New password</label>
          <input id="a-new" name="newPassword" type="password" minLength={10} maxLength={72} autoComplete="new-password" aria-describedby="a-new-help" />
          <span id="a-new-help" className="adm-muted">
            At least 10 characters. Empty = keep the old one.
          </span>
        </div>
        <div className="adm-field">
          <label htmlFor="a-repeat">New password again</label>
          <input id="a-repeat" name="repeat" type="password" autoComplete="new-password" />
        </div>
        <div className="adm-field">
          <label htmlFor="a-current">Current password (required)</label>
          <input id="a-current" name="currentPassword" type="password" required autoComplete="current-password" />
        </div>
        {error && (
          <p className="adm-alert is-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="adm-alert is-ok" role="status">
            {notice}
          </p>
        )}
        <button type="submit" className="adm-btn is-primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </form>
    </>
  );
}
