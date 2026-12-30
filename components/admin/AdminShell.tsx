'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Car, ExternalLink, LogOut, Plus, Users } from 'lucide-react';
import { Wordmark } from '@/components/admin/ui';

type Role = 'admin' | 'editor';

export default function AdminShell({
  username,
  role,
  children,
}: {
  username: string;
  role: Role;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === '/admin/login') return <div className="adm min-h-screen antialiased">{children}</div>;

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  const onNew = pathname === '/admin/cars/new';
  const onUsers = pathname.startsWith('/admin/users');
  const nav = [
    { href: '/admin', label: 'Inventory', icon: Car, active: !onNew && !onUsers },
    { href: '/admin/cars/new', label: 'Add a car', icon: Plus, active: onNew },
    ...(role === 'admin' ? [{ href: '/admin/users', label: 'Users', icon: Users, active: onUsers }] : []),
  ];

  // The car form pins its own save bar to the bottom of the screen on phones.
  const onCarForm = pathname.startsWith('/admin/cars/');

  return (
    <div className="adm min-h-screen antialiased lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)]">
      <aside className="adm-dark sticky top-0 hidden h-screen flex-col bg-(--adm-ink) p-4 text-white lg:flex">
        <Link href="/admin" className="self-start rounded-md px-3 pb-3 pt-5">
          <Wordmark />
        </Link>

        <nav aria-label="Admin" className="mt-6 space-y-1">
          {nav.map(({ href, label, icon: Icon, active }) => (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors ${
                active ? 'bg-white text-(--adm-ink)' : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-(--adm-red)' : ''}`} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto space-y-3">
          <Link
            href="/pre-owned-cars"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            View website
          </Link>
          <div className="flex items-center gap-3 border-t border-white/15 px-3 pt-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{username}</p>
              <p className="text-xs text-white/60">{role === 'admin' ? 'Administrator' : 'Editor'}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <header className="adm-dark sticky top-0 z-30 flex h-14 items-center justify-between bg-(--adm-ink) pl-4 pr-1 text-white lg:hidden">
        <Link href="/admin" className="rounded-md pt-1">
          <Wordmark />
        </Link>
        <div className="flex">
          <Link
            href="/pre-owned-cars"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View website"
            className="flex h-11 w-11 items-center justify-center text-white/80"
          >
            <ExternalLink className="h-5 w-5" />
          </Link>
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            className="flex h-11 w-11 cursor-pointer items-center justify-center text-white/80"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main
        className={`mx-auto w-full max-w-[82rem] px-4 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8 ${
          onCarForm ? 'pb-6' : 'pb-24'
        }`}
      >
        {children}
      </main>

      {!onCarForm && (
        <nav
          aria-label="Admin"
          className="fixed inset-x-0 bottom-0 z-30 flex border-t border-(--adm-line) bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          {nav.map(({ href, label, icon: Icon, active }) => (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                active ? 'text-(--adm-red)' : 'text-(--adm-muted)'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
