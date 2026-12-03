// First-time setup: copies the built-in content into the empty database.
'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from './api';

export default function SetupButton({ sections }: { sections: string[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function setup() {
    setBusy(true);
    setError('');
    try {
      // The profile goes last: once it exists the website trusts the database.
      for (const key of [...sections.filter((s) => s !== 'profile'), 'profile']) {
        await api(`/api/admin/${key}`, 'PATCH', { action: 'defaults' });
      }
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="adm-btn is-primary" disabled={busy} onClick={setup}>
        {busy ? 'Copying…' : 'Copy content into the database'}
      </button>
      {error && (
        <p className="adm-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
