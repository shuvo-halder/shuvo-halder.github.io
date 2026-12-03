// Messages from the contact form.
'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

interface Message {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export default function Inbox() {
  const router = useRouter();
  const [items, setItems] = useState<Message[] | null>(null);
  const [openId, setOpenId] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await api<Message[]>('/api/admin/messages'));
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(work: () => Promise<unknown>) {
    setError('');
    try {
      await work();
    } catch (err) {
      setError((err as Error).message);
    }
    await load();
    router.refresh(); // unread number in the menu
  }

  const mark = (m: Message, read: boolean) => run(() => api(`/api/admin/messages/${m._id}`, 'PUT', { read }));

  function toggle(m: Message) {
    const opening = openId !== m._id;
    setOpenId(opening ? m._id : '');
    if (opening && !m.read) mark(m, true);
  }

  return (
    <>
      <h1>Messages</h1>
      {error && (
        <p className="adm-alert is-error" role="alert">
          {error}
        </p>
      )}
      {!items && !error && <p role="status">Loading…</p>}
      {items?.length === 0 && <p className="adm-muted">No messages yet.</p>}
      {items && items.length > 0 && (
        <ul className="adm-list">
          {items.map((m) => (
            <li key={m._id} className="adm-row is-stack">
              <button type="button" className="adm-row-main" aria-expanded={openId === m._id} onClick={() => toggle(m)}>
                <strong>
                  {m.subject} {!m.read && <span className="adm-badge">New</span>}
                </strong>
                <span>
                  {m.name} · {m.email} · {new Date(m.createdAt).toLocaleString()}
                </span>
              </button>
              {openId === m._id && (
                <div className="adm-message">
                  <p>{m.message}</p>
                  <div className="adm-actions">
                    <a className="adm-btn is-primary" href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>
                      Reply by email
                    </a>
                    <button
                      type="button"
                      className="adm-btn"
                      onClick={() => {
                        setOpenId('');
                        mark(m, false);
                      }}
                    >
                      Mark unread
                    </button>
                    <button
                      type="button"
                      className="adm-btn is-danger"
                      onClick={() => {
                        if (window.confirm('Delete this message? This cannot be undone.')) {
                          run(() => api(`/api/admin/messages/${m._id}`, 'DELETE'));
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
