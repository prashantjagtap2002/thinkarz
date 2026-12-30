import type { Metadata } from 'next';
import AdminShell from '@/components/admin/AdminShell';
import { getAdminSession } from '@/lib/adminSession';
import './admin.css';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  return (
    <AdminShell username={session?.username ?? 'admin'} role={session?.role ?? 'editor'}>
      {children}
    </AdminShell>
  );
}
