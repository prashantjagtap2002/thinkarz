import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/adminSession';
import { AdminUsersTableMissingError, listAdminUsers, type AdminUser } from '@/lib/adminUsers';
import AdminUsersManager from '@/components/admin/AdminUsersManager';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const session = await getAdminSession();
  if (!session) redirect('/admin/login?next=/admin/users');

  // Editors can manage inventory but not other people's access.
  if (session.role !== 'admin') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-extrabold tracking-tight">Only administrators can manage users</h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-(--adm-muted)">
          Your login is an editor, so you can manage cars. Ask an administrator if you need more access.
        </p>
        <Link href="/admin" className="adm-btn adm-btn-ink mt-6">
          Go to inventory
        </Link>
      </div>
    );
  }

  let users: AdminUser[] = [];
  let setupRequired = false;

  try {
    users = await listAdminUsers();
  } catch (err) {
    if (err instanceof AdminUsersTableMissingError) {
      setupRequired = true;
    } else {
      throw err;
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Users</h1>
        <p className="mt-1 text-sm text-(--adm-muted)">Give each person their own login, and remove it when they leave.</p>
      </div>

      <AdminUsersManager
        initialUsers={users}
        currentUsername={session.username}
        setupRequired={setupRequired}
      />
    </div>
  );
}
