// Restore a backup file. The current content is downloaded first, so a
// restore can always be undone with that file.
'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { api } from './api';

async function downloadCurrent() {
  const res = await fetch('/api/admin/export', { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not back up the current content, so nothing was changed.');
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = `portfolio-before-restore-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export default function RestoreButton() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function restore(file: File | undefined) {
    if (!file) return;
    setError('');
    setNotice('');
    let data: unknown;
    try {
      if (file.size > 4 * 1024 * 1024) throw new Error('The file is too big. The limit is 4 MB.');
      try {
        data = JSON.parse(await file.text());
      } catch {
        throw new Error('This is not a portfolio backup file.');
      }
      if (
        !window.confirm(
          `Restore "${file.name}"?\n\nAll content on the website is replaced by this file. The current content is downloaded first.`,
        )
      ) {
        return;
      }
      setBusy(true);
      await downloadCurrent();
      const done = await api<{ count: number; missingFiles: number }>('/api/admin/import', 'POST', data);
      setNotice(
        `Restored ${done.count} entries. The website is updated.` +
          (done.missingFiles
            ? ` ${done.missingFiles} uploaded file(s) no longer exist: upload the photo or PDF again.`
            : ''),
      );
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept="application/json,.json"
        aria-label="Backup file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          restore(file);
        }}
      />
      <button type="button" className="adm-btn" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? 'Restoring…' : 'Restore backup'}
      </button>
      {error && (
        <p className="adm-alert is-error adm-full" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="adm-alert is-ok adm-full" role="status">
          {notice}
        </p>
      )}
    </>
  );
}
