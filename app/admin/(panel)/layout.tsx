import { redirect } from 'next/navigation';
import AdminShell from '../../../components/admin/AdminShell';
import { getAdminSession } from '../../../lib/auth';
import { dbConnect } from '../../../lib/db';
import { MessageModel } from '../../../lib/models';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect('/admin/login');
  const unread = (await dbConnect()) ? await MessageModel.countDocuments({ read: { $ne: true } }) : 0;
  return (
    <AdminShell email={session.email} unread={unread}>
      {children}
    </AdminShell>
  );
}
