// Editor for lists: add, edit, hide, reorder, delete.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminCollection } from '../../lib/admin-config';
import { api } from './api';
import { Fields, toForm, useUnsaved, type Values } from './Fields';

type Item = Values & { _id: string };

function cell(value: unknown): string {
  if (Array.isArray(value)) {
    const parts = value.map((v) =>
      v && typeof v === 'object' ? `${(v as Values).name ?? ''} $${(v as Values).price ?? ''}` : String(v),
    );
    return parts.slice(0, 4).join(', ') + (parts.length > 4 ? '…' : '');
  }
  const s = String(value ?? '');
  return s.length > 90 ? `${s.slice(0, 90)}…` : s;
}

export default function ListEditor({ config }: { config: AdminCollection }) {
  const url = `/api/admin/${config.key}`;
  const [items, setItems] = useState<Item[] | null>(null);
  const [editing, setEditing] = useState<{ id: string | null; values: Values } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  useUnsaved(dirty);

  const load = useCallback(async () => {
    try {
      setItems(await api<Item[]>(url));
    } catch (err) {
      setError((err as Error).message);
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load]);

  /** Run one change, then show the fresh list. Returns true when it worked. */
  async function run(work: () => Promise<unknown>, done: string): Promise<boolean> {
    setBusy(true);
    setError('');
    setNotice('');
    let ok = true;
    try {
      await work();
      setNotice(done);
    } catch (err) {
      ok = false;
      setError((err as Error).message);
    }
    // After an error the list may not match the database either.
    await load();
    setBusy(false);
    return ok;
  }

  function open(item: Item | null) {
    setEditing({ id: item?._id ?? null, values: toForm(config, item ?? {}) });
    setDirty(false);
    setError('');
    setNotice('');
    window.scrollTo({ top: 0 });
    setTimeout(() => heading.current?.focus(), 0);
  }

  function close() {
    if (dirty && !window.confirm('Leave without saving?')) return;
    setEditing(null);
    setDirty(false);
    setError('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const ok = await run(
      () => api(editing.id ? `${url}/${editing.id}` : url, editing.id ? 'PUT' : 'POST', editing.values),
      'Saved. The website is updated.',
    );
    if (ok) {
      setEditing(null);
      setDirty(false);
    }
  }

  async function move(index: number, by: number) {
    if (!items) return;
    const next = [...items];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setItems(next);
    await run(() => api(url, 'PATCH', { ids: next.map((i) => i._id) }), 'New order saved.');
  }

  const [titleKey, ...restKeys] = config.listColumns;

  const messages = (
    <>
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
    </>
  );

  if (editing) {
    return (
      <form onSubmit={save}>
        <h1 ref={heading} tabIndex={-1}>
          {editing.id ? `Edit ${config.singular}` : `New ${config.singular}`}
        </h1>
        {messages}
        <div className="adm-panel">
          <Fields
            config={config}
            values={editing.values}
            onChange={(values) => {
              setEditing({ ...editing, values });
              setDirty(true);
            }}
          />
        </div>
        <div className="adm-savebar">
          <button type="submit" className="adm-btn is-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className="adm-btn" onClick={close}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <>
      <div className="adm-head">
        <h1>{config.label}</h1>
        <button type="button" className="adm-btn is-primary" onClick={() => open(null)} disabled={!items}>
          + New {config.singular}
        </button>
      </div>
      {config.help && <p className="adm-muted">{config.help}</p>}
      {messages}
      {!items && !error && <p role="status">Loading…</p>}
      {items?.length === 0 && <p className="adm-muted">Nothing here yet.</p>}
      {items && items.length > 0 && (
        <ul className="adm-list">
          {items.map((item, i) => {
            const name = cell(item[titleKey]);
            const shown = item.published !== false;
            return (
              <li key={item._id} className="adm-row">
                <button type="button" className="adm-row-main" onClick={() => open(item)}>
                  <strong>
                    {name || '(no title)'} {!shown && <span className="adm-badge is-grey">Hidden</span>}
                  </strong>
                  <span>{restKeys.map((k) => cell(item[k])).filter(Boolean).join(' · ')}</span>
                </button>
                <div className="adm-actions">
                  <button type="button" className="adm-btn" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={`Move ${name} up`}>
                    ↑
                  </button>
                  <button type="button" className="adm-btn" disabled={busy || i === items.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${name} down`}>
                    ↓
                  </button>
                  <button type="button" className="adm-btn" disabled={busy} onClick={() => run(() => api(`${url}/${item._id}`, 'PUT', { published: !shown }), shown ? 'Hidden from the website.' : 'Shown on the website.')} aria-label={`${shown ? 'Hide' : 'Show'} ${name}`}>
                    {shown ? 'Hide' : 'Show'}
                  </button>
                  <button type="button" className="adm-btn" onClick={() => open(item)} aria-label={`Edit ${name}`}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="adm-btn is-danger"
                    disabled={busy}
                    aria-label={`Delete ${name}`}
                    onClick={() => {
                      if (window.confirm(`Delete "${name}"? This cannot be undone.`)) {
                        run(() => api(`${url}/${item._id}`, 'DELETE'), 'Deleted.');
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {items && (
        <details className="adm-more">
          <summary>Load default content</summary>
          <p className="adm-muted">
            Replaces everything in this list with the content built into the website code.
          </p>
          <button
            type="button"
            className="adm-btn is-danger"
            disabled={busy}
            onClick={() => {
              if (items.length === 0 || window.confirm(`Replace all ${items.length} entries? This cannot be undone.`)) {
                run(() => api(url, 'PATCH', { action: 'defaults' }), 'Default content loaded.');
              }
            }}
          >
            Replace with default content
          </button>
        </details>
      )}
    </>
  );
}
