import { redirect } from 'next/navigation';
import AdminShell from '../../../components/admin/AdminShell';
import { getAdminSession } from '../../../lib/auth';
import { getRequestDatabase } from '../../../lib/db';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect('/admin/login');
  const db = await getRequestDatabase();
  const unread = db ? await db.collections.messages.countDocuments({ read: { $ne: true } }) : 0;
  return (
    <AdminShell email={session.email} unread={unread}>
      {children}
    </AdminShell>
  );
}
