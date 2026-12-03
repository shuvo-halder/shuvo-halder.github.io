// Form fields of the admin panel, driven by lib/admin-config.ts.
'use client';

import { useEffect, useRef, useState } from 'react';
import type { AdminCollection, AdminField } from '../../lib/admin-config';
import { api, upload, type UploadedFile } from './api';

export type Values = Record<string, unknown>;
type Row = Record<string, string | number>;

/** Database values -> what the form edits (lists become text, one per line). */
export function toForm(config: AdminCollection, item: Values): Values {
  const out: Values = {};
  for (const f of config.fields) {
    const v = item[f.key];
    if (f.type === 'checkbox') out[f.key] = v !== false && v !== undefined ? Boolean(v) : v === undefined;
    else if (f.type === 'list') out[f.key] = Array.isArray(v) ? v.join('\n') : '';
    else if (f.type === 'rows') out[f.key] = Array.isArray(v) ? v.map((row) => ({ ...row })) : [];
    else if (f.type === 'number') out[f.key] = v ?? (f.key === 'readingTimeMinutes' ? 5 : 0);
    else if (f.type === 'select') {
      out[f.key] = f.options?.some((o) => o.value === (v ?? '')) ? v ?? '' : f.options?.[0]?.value ?? '';
    } else out[f.key] = v ?? '';
  }
  return out;
}

function Rows({ field, value, onChange }: { field: AdminField; value: Row[]; onChange: (rows: Row[]) => void }) {
  const cols = field.columns || [];
  const set = (i: number, key: string, v: string) =>
    onChange(value.map((row, n) => (n === i ? { ...row, [key]: v } : row)));
  const move = (i: number, by: number) => {
    const next = [...value];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  return (
    <div className="adm-rows">
      {value.map((row, i) => (
        <div key={i} className="adm-rows-item">
          <div className="adm-rows-cols">
            {cols.map((c) => (
              <label key={c.key} className={c.type === 'number' ? 'is-narrow' : undefined}>
                <span>{c.label}</span>
                <input
                  type={c.type === 'number' ? 'number' : 'text'}
                  min={c.type === 'number' ? 0 : undefined}
                  step={c.type === 'number' ? 'any' : undefined}
                  value={row[c.key] ?? ''}
                  onChange={(e) => set(i, c.key, e.target.value)}
                />
              </label>
            ))}
          </div>
          <div className="adm-actions">
            <button type="button" className="adm-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move line ${i + 1} up`}>
              ↑
            </button>
            <button type="button" className="adm-btn" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label={`Move line ${i + 1} down`}>
              ↓
            </button>
            <button type="button" className="adm-btn is-danger" onClick={() => onChange(value.filter((_, n) => n !== i))} aria-label={`Remove line ${i + 1}`}>
              Remove
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="adm-btn"
        onClick={() => onChange([...value, Object.fromEntries(cols.map((c) => [c.key, c.type === 'number' ? 0 : '']))])}
      >
        + Add line
      </button>
    </div>
  );
}

function FileField({ field, id, value, onChange }: { field: AdminField; id: string; value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [library, setLibrary] = useState<UploadedFile[] | null>(null);
  const image = field.type === 'image';

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange((await upload(file)).url);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  async function openLibrary() {
    if (library) return setLibrary(null);
    setError('');
    try {
      const all = await api<UploadedFile[]>('/api/admin/media');
      setLibrary(all.filter((f) => f.mime.startsWith('image/') === image));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="adm-file">
      {image && value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="adm-preview" />
      )}
      <input id={id} type="text" inputMode="url" value={value} placeholder="https://… or upload a file" onChange={(e) => onChange(e.target.value)} />
      <div className="adm-actions">
        <input
          ref={input}
          type="file"
          hidden
          accept={image ? 'image/png,image/jpeg,image/webp,image/gif' : 'application/pdf'}
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button type="button" className="adm-btn" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Uploading…' : 'Upload'}
        </button>
        <button type="button" className="adm-btn" onClick={openLibrary}>
          {library ? 'Close list' : 'Choose uploaded'}
        </button>
        {value && (
          <>
            <a className="adm-btn" href={value} target="_blank" rel="noopener noreferrer">
              Open
            </a>
            <button type="button" className="adm-btn" onClick={() => onChange('')}>
              Clear
            </button>
          </>
        )}
      </div>
      {library &&
        (library.length === 0 ? (
          <p className="adm-muted">Nothing uploaded yet.</p>
        ) : (
          <div className="adm-pick">
            {library.map((f) => (
              <button
                key={f._id}
                type="button"
                onClick={() => {
                  onChange(`/api/media/${f._id}`);
                  setLibrary(null);
                }}
              >
                {image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/media/${f._id}`} alt="" loading="lazy" />
                )}
                <span>{f.filename}</span>
              </button>
            ))}
          </div>
        ))}
      {error && (
        <p className="adm-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Field({ field, value, onChange }: { field: AdminField; value: unknown; onChange: (v: unknown) => void }) {
  const id = `f-${field.key}`;
  const helpId = field.help ? `${id}-help` : undefined;
  const help = field.help && (
    <span id={helpId} className="adm-muted">
      {field.help}
    </span>
  );
  if (field.type === 'checkbox') {
    return (
      <div className="adm-field is-full">
        <label className="adm-check">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
          {field.label}
        </label>
        {help}
      </div>
    );
  }
  if (field.type === 'rows') {
    return (
      <fieldset className="adm-field is-full">
        <legend>{field.label}</legend>
        {help}
        <Rows field={field} value={(value as Row[]) || []} onChange={onChange} />
      </fieldset>
    );
  }
  const text = String(value ?? '');
  const long = field.type === 'textarea' || field.type === 'list';
  const file = field.type === 'image' || field.type === 'file';
  return (
    <div className={`adm-field${long || file ? ' is-full' : ''}`}>
      <label htmlFor={id}>
        {field.label}
        {field.required && <span className="adm-req"> (required)</span>}
      </label>
      {long ? (
        <textarea id={id} aria-describedby={helpId} value={text} required={field.required} rows={Math.min(Math.max(text.split('\n').length + 1, 3), 14)} onChange={(e) => onChange(e.target.value)} />
      ) : field.type === 'select' ? (
        <select id={id} aria-describedby={helpId} value={text} onChange={(e) => onChange(e.target.value)}>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : file ? (
        <FileField field={field} id={id} value={text} onChange={onChange} />
      ) : (
        <input
          id={id}
          aria-describedby={helpId}
          type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : 'text'}
          min={field.type === 'number' ? 0 : undefined}
          inputMode={field.type === 'url' ? 'url' : undefined}
          value={text}
          required={field.required}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {help}
    </div>
  );
}

/** The whole form, with one fold-out block per group when there are groups. */
export function Fields({ config, values, onChange }: { config: AdminCollection; values: Values; onChange: (v: Values) => void }) {
  const draw = (fields: AdminField[]) => (
    <div className="adm-grid">
      {fields.map((f) => (
        <Field key={f.key} field={f} value={values[f.key]} onChange={(v) => onChange({ ...values, [f.key]: v })} />
      ))}
    </div>
  );
  const groups = [...new Set(config.fields.map((f) => f.group || ''))];
  if (groups.length === 1) return draw(config.fields);
  return (
    <>
      {groups.map((g, i) => (
        <details key={g} className="adm-panel adm-group" open={i === 0 || groups.length <= 4}>
          <summary>{g}</summary>
          {draw(config.fields.filter((f) => (f.group || '') === g))}
        </details>
      ))}
    </>
  );
}

/** Ask before leaving the page with unsaved changes. */
export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    // Menu links change the page without a full load, so ask on click too.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest('a');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      if (!window.confirm('You have unsaved changes. Leave without saving?')) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', onLeave);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onLeave);
      document.removeEventListener('click', onClick, true);
    };
  }, [dirty]);
}
