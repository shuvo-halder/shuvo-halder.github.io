import AccountForm from '../../../../components/admin/AccountForm';
import { getAdminSession } from '../../../../lib/auth';

export default async function AccountPage() {
  const session = await getAdminSession();
  return <AccountForm email={session?.email ?? ''} />;
}
