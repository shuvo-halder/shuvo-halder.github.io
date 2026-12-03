import { redirect } from 'next/navigation';
import LoginForm from './LoginForm';
import { getAdminSession } from '../../../lib/auth';

export const metadata = { title: 'Admin login' };
export const dynamic = 'force-dynamic';

export default async function AdminLoginPage({ searchParams: pendingSearchParams }: { searchParams: Promise<{ next?: string }> }) {
  // Only paths inside the panel: a link must not send you to another site.
  const searchParams = await pendingSearchParams;
  const wanted = typeof searchParams.next === 'string' ? searchParams.next : '';
  const next = /^\/admin(\/[a-z]+)?$/.test(wanted) && wanted !== '/admin/login' ? wanted : '/admin';
  if (await getAdminSession()) redirect(next);
  return <LoginForm next={next} />;
}
