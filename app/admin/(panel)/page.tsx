import Link from 'next/link';
import { isResetMode } from '../../../lib/auth';
import { dbConnect } from '../../../lib/db';
import { LISTS } from '../../../lib/admin-config';
import { COLLECTIONS, MessageModel, ProfileModel } from '../../../lib/models';
import RestoreButton from '../../../components/admin/RestoreButton';
import SetupButton from '../../../components/admin/SetupButton';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const conn = await dbConnect();
  if (!conn) {
    return (
      <>
        <h1>Dashboard</h1>
        <div className="adm-alert is-error" role="alert">
          <strong>Cannot reach the database.</strong> The website shows its built-in content and nothing can be
          edited. Check <code>MONGODB_URI</code> in Vercel, and in MongoDB Atlas open Network Access and allow{' '}
          <code>0.0.0.0/0</code>. A free Atlas cluster also pauses after a long time without use; press Resume there.
        </div>
      </>
    );
  }

  const [counts, hasProfile, unread, latest] = await Promise.all([
    Promise.all(
      LISTS.map(async (c) => ({
        key: c.key,
        label: c.label,
        total: await COLLECTIONS[c.key].countDocuments(),
        off: await COLLECTIONS[c.key].countDocuments({ published: false }),
      })),
    ),
    ProfileModel.exists({}),
    MessageModel.countDocuments({ read: { $ne: true } }),
    MessageModel.find().sort({ createdAt: -1 }).limit(4).lean(),
  ]);

  return (
    <>
      <h1>Dashboard</h1>
      {isResetMode() && (
        <div className="adm-alert is-error" role="alert">
          <strong>Password reset mode is on.</strong> Remove <code>ADMIN_RESET</code> in Vercel and redeploy.
        </div>
      )}
      {!hasProfile && (
        <div className="adm-alert">
          <p>
            <strong>The database is empty.</strong> The website shows its built-in content for now. Copy that content
            into the database so you can edit it.
          </p>
          <SetupButton sections={['profile', ...counts.filter((c) => c.total === 0).map((c) => c.key)]} />
        </div>
      )}

      <div className="adm-quick">
        <Link href="/admin/profile" className="adm-card">
          <strong>Profile</strong>
          <span>Name, photo, resume, bio, links</span>
        </Link>
        <Link href="/admin/site" className="adm-card">
          <strong>Site settings</strong>
          <span>Headings, terminal, services text, SEO</span>
        </Link>
        <Link href="/admin/messages" className="adm-card">
          <strong>Messages</strong>
          <span>{unread ? `${unread} unread` : 'No unread messages'}</span>
        </Link>
      </div>

      <h2>Content</h2>
      <div className="adm-stats">
        {counts.map((c) => (
          <Link key={c.key} href={`/admin/${c.key}`} className="adm-card">
            <b>{c.total}</b>
            <strong>{c.label}</strong>
            {c.off > 0 && <span>{c.off} hidden</span>}
          </Link>
        ))}
      </div>

      <h2>Latest messages</h2>
      {latest.length === 0 ? (
        <p className="adm-muted">No messages yet.</p>
      ) : (
        <ul className="adm-list">
          {latest.map((m) => {
            const msg = m as unknown as { _id: unknown; name: string; subject: string; read: boolean; createdAt: Date };
            return (
              <li key={String(msg._id)} className="adm-row">
                <Link href="/admin/messages" className="adm-row-main">
                  <strong>
                    {msg.name} {!msg.read && <span className="adm-badge">New</span>}
                  </strong>
                  <span>{msg.subject}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <h2>Backup</h2>
      <p className="adm-muted">Download all content as one file, or bring back an earlier file. Uploaded photos and PDFs are not in it; they
        stay under Files.</p>
      <div className="adm-actions">
        <a className="adm-btn" href="/api/admin/export" download>
          Download backup
        </a>
        <RestoreButton />
      </div>
    </>
  );
}
