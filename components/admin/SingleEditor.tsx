// Editor for the one-of-a-kind documents: Site settings and Profile.
'use client';

import { useEffect, useState } from 'react';
import type { AdminCollection } from '../../lib/admin-config';
import { api } from './api';
import { Fields, toForm, useUnsaved, type Values } from './Fields';

export default function SingleEditor({ config }: { config: AdminCollection }) {
  const [values, setValues] = useState<Values | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useUnsaved(dirty);

  useEffect(() => {
    api<Values>(`/api/admin/${config.key}`)
      .then((doc) => setValues(toForm(config, doc)))
      .catch((err) => setError(err.message));
  }, [config]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await api<Values>(`/api/admin/${config.key}`, 'PUT', values);
      setValues(toForm(config, saved));
      setDirty(false);
      setNotice('Saved. The website is updated.');
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <h1>{config.label}</h1>
      <p className="adm-muted">{config.help}</p>
      {!values && !error && <p role="status">Loading…</p>}
      {!values && error && (
        <p className="adm-alert is-error" role="alert">
          {error}
        </p>
      )}
      {values && (
        // noValidate: a required field inside a closed block could not be
        // focused by the browser; the server checks it and answers instead.
        <form onSubmit={save} noValidate>
          <Fields
            config={config}
            values={values}
            onChange={(v) => {
              setValues(v);
              setDirty(true);
              setNotice('');
            }}
          />
          <div className="adm-savebar">
            <button type="submit" className="adm-btn is-primary" disabled={busy || !dirty}>
              {busy ? 'Saving…' : 'Save'}
            </button>
            {error ? (
              <span className="adm-error" role="alert">
                {error}
              </span>
            ) : (
              <span className="adm-muted" role="status">
                {notice || (dirty ? 'Not saved yet' : '')}
              </span>
            )}
          </div>
        </form>
      )}
    </>
  );
}
