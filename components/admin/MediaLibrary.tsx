// Uploaded photos and PDFs.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, upload, type UploadedFile } from './api';

const size = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default function MediaLibrary() {
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<UploadedFile[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await api<UploadedFile[]>('/api/admin/media'));
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (err) {
      setError((err as Error).message);
    }
    await load();
    setBusy(false);
  }

  return (
    <>
      <div className="adm-head">
        <h1>Files</h1>
        <input
          ref={input}
          type="file"
          hidden
          accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) run(() => upload(file));
          }}
        />
        <button type="button" className="adm-btn is-primary" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Working…' : 'Upload file'}
        </button>
      </div>
      <p className="adm-muted">
        PNG, JPG, WebP, GIF or PDF, up to 4 MB each. {items && `Used: ${size(items.reduce((n, f) => n + f.size, 0))} of 200 MB.`}
      </p>
      {error && (
        <p className="adm-alert is-error" role="alert">
          {error}
        </p>
      )}
      {!items && !error && <p role="status">Loading…</p>}
      {items?.length === 0 && <p className="adm-muted">Nothing uploaded yet.</p>}
      {items && items.length > 0 && (
        <div className="adm-media">
          {items.map((f) => (
            <div key={f._id} className="adm-panel">
              {f.mime.startsWith('image/') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/media/${f._id}`} alt="" loading="lazy" />
              ) : (
                <div className="adm-pdf" aria-hidden="true">
                  PDF
                </div>
              )}
              <strong>{f.filename}</strong>
              <span className="adm-muted">{size(f.size)}</span>
              <div className="adm-actions">
                <a className="adm-btn" href={`/api/media/${f._id}`} target="_blank" rel="noopener noreferrer">
                  Open
                </a>
                <button
                  type="button"
                  className="adm-btn is-danger"
                  disabled={busy}
                  aria-label={`Delete ${f.filename}`}
                  onClick={() => {
                    if (window.confirm(`Delete "${f.filename}"? This cannot be undone.`)) {
                      run(() => api(`/api/admin/media/${f._id}`, 'DELETE'));
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
