'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound, Plus, Power, Trash2 } from 'lucide-react';
import type { AdminUser } from '@/lib/adminUsers';
import { Dialog, Field, Notice, Panel } from '@/components/admin/ui';

type Role = 'admin' | 'editor';

type NewUserForm = {
  name: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: Role;
};

const EMPTY_FORM: NewUserForm = {
  name: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: 'editor',
};

function generatePassword(): string {
  const letters = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = letters + digits + symbols;

  const bytes = new Uint32Array(14);
  crypto.getRandomValues(bytes);

  // Guarantee the mix the server-side strength check asks for.
  const chars = [
    letters[bytes[0] % letters.length],
    digits[bytes[1] % digits.length],
    symbols[bytes[2] % symbols.length],
  ];
  for (let i = 3; i < bytes.length; i += 1) {
    chars.push(all[bytes[i] % all.length]);
  }
  return chars.join('');
}

function formatDate(value: string | null): string {
  if (!value) return 'Never';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function AdminUsersManager({
  initialUsers,
  currentUsername,
  setupRequired,
}: {
  initialUsers: AdminUser[];
  currentUsername: string;
  setupRequired: boolean;
}) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUser[]>(initialUsers);
  const [showAddForm, setShowAddForm] = useState(initialUsers.length === 0 && !setupRequired);
  const [form, setForm] = useState<NewUserForm>(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [resetTarget, setResetTarget] = useState<AdminUser | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetErrors, setResetErrors] = useState<string[]>([]);

  function set<K extends keyof NewUserForm>(key: K, value: NewUserForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setErrors([]);
    setNotice('');

    const clientErrors: string[] = [];
    if (form.name.trim().length < 2) clientErrors.push('Full name must be at least 2 characters long.');
    if (form.username.trim().length < 3) clientErrors.push('Username must be at least 3 characters long.');
    if (!/^[a-zA-Z0-9._-]*$/.test(form.username.trim())) {
      clientErrors.push('Username may only contain letters, numbers, dots, hyphens and underscores.');
    }
    if (form.password.length < 8) clientErrors.push('Password must be at least 8 characters long.');
    if (!/[a-zA-Z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      clientErrors.push('Password must contain at least one letter and one number.');
    }
    if (form.password !== form.confirmPassword) clientErrors.push('The two passwords do not match.');

    if (clientErrors.length > 0) {
      setErrors(clientErrors);
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          username: form.username.trim(),
          email: form.email.trim() || null,
          password: form.password,
          role: form.role,
        }),
      });
      const data = await res.json();
      setIsSaving(false);

      if (!res.ok) {
        setErrors(data.errors || [data.error || 'Could not create this user.']);
        return;
      }

      setUsers((prev) => [...prev, data.user]);
      setNotice(`User "${data.user.username}" created. Share the password with them securely.`);
      setForm(EMPTY_FORM);
      setShowAddForm(false);
      router.refresh();
    } catch {
      setIsSaving(false);
      setErrors(['Network error while creating the user.']);
    }
  }

  async function toggleActive(user: AdminUser) {
    setErrors([]);
    setNotice('');
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !user.active }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrors(data.errors || [data.error || 'Could not update this user.']);
        return;
      }

      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      setNotice(`"${user.username}" is now ${data.user.active ? 'active' : 'suspended'}.`);
    } catch {
      setErrors(['Network error while updating the user.']);
    }
  }

  async function changeRole(user: AdminUser, role: Role) {
    setErrors([]);
    setNotice('');
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrors(data.errors || [data.error || 'Could not update this user.']);
        return;
      }

      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      setNotice(`"${user.username}" is now ${role === 'admin' ? 'an Administrator' : 'an Editor'}.`);
    } catch {
      setErrors(['Network error while updating the user.']);
    }
  }

  async function confirmReset() {
    if (!resetTarget) return;
    setResetErrors([]);

    setIsResetting(true);
    try {
      const res = await fetch(`/api/admin/users/${resetTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: resetPassword }),
      });
      const data = await res.json();
      setIsResetting(false);

      if (!res.ok) {
        setResetErrors(data.errors || [data.error || 'Could not reset the password.']);
        return;
      }

      setNotice(`Password updated for "${resetTarget.username}".`);
      setResetTarget(null);
      setResetPassword('');
    } catch {
      setIsResetting(false);
      setResetErrors(['Network error while resetting the password.']);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setErrors([]);

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      setIsDeleting(false);

      if (!res.ok) {
        setErrors([data.error || 'Could not delete this user.']);
        setDeleteTarget(null);
        return;
      }

      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setNotice(`User "${deleteTarget.username}" removed.`);
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setIsDeleting(false);
      setErrors(['Network error while deleting the user.']);
    }
  }

  if (setupRequired) {
    return (
      <Panel title="One setup step first">
        <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-(--adm-muted)">
          <p>
            The database doesn&rsquo;t have a place to store users yet. In Supabase, open{' '}
            <strong className="text-(--adm-text)">SQL Editor</strong>, start a new query, paste in the contents of{' '}
            <code className="rounded bg-(--adm-canvas) px-1.5 py-0.5 text-xs text-(--adm-text)">
              supabase/add_featured_and_admin_users.sql
            </code>{' '}
            and run it. Then reload this page.
          </p>
          <p>Until then, only the main administrator login works.</p>
        </div>
      </Panel>
    );
  }

  function closeAddForm() {
    setForm(EMPTY_FORM);
    setShowAddForm(false);
    setErrors([]);
  }

  function startReset(user: AdminUser) {
    setResetErrors([]);
    setResetPassword('');
    setResetTarget(user);
  }

  return (
    <div className="space-y-4">
      <Notice tone="error" messages={errors} onDismiss={() => setErrors([])} />
      <Notice tone="success" messages={notice ? [notice] : []} onDismiss={() => setNotice('')} />

      {showAddForm ? (
        <Panel title="New user">
          <form onSubmit={handleCreate}>
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field id="user-name" label="Full name">
                <input
                  id="user-name"
                  className="adm-input"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  autoComplete="off"
                  required
                />
              </Field>
              <Field id="user-username" label="Username" hint="Letters, numbers, dots, hyphens and underscores">
                <input
                  id="user-username"
                  className="adm-input lowercase"
                  value={form.username}
                  onChange={(e) => set('username', e.target.value.replace(/\s/g, '').toLowerCase())}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                />
              </Field>
              <Field id="user-email" label="Email (optional)">
                <input
                  id="user-email"
                  type="email"
                  className="adm-input"
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                  autoComplete="off"
                />
              </Field>
              <Field
                id="user-password"
                label="Password"
                hint={
                  <button
                    type="button"
                    onClick={() => {
                      const generated = generatePassword();
                      setForm((prev) => ({ ...prev, password: generated, confirmPassword: generated }));
                      setShowPassword(true);
                    }}
                    className="cursor-pointer rounded font-semibold text-(--adm-text) underline underline-offset-2"
                  >
                    Generate a strong password
                  </button>
                }
              >
                <div className="relative">
                  <input
                    id="user-password"
                    type={showPassword ? 'text' : 'password'}
                    className="adm-input"
                    style={{ paddingRight: '3rem' }}
                    value={form.password}
                    onChange={(e) => set('password', e.target.value)}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-(--adm-muted) hover:text-(--adm-text)"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <Field id="user-confirm" label="Confirm password">
                <input
                  id="user-confirm"
                  type={showPassword ? 'text' : 'password'}
                  className="adm-input"
                  value={form.confirmPassword}
                  onChange={(e) => set('confirmPassword', e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </Field>
              <Field
                id="user-role"
                label="Role"
                hint={form.role === 'admin' ? 'Can manage cars and users' : 'Can manage cars only'}
              >
                <select
                  id="user-role"
                  className="adm-input"
                  value={form.role}
                  onChange={(e) => set('role', e.target.value as Role)}
                >
                  <option value="editor">Editor</option>
                  <option value="admin">Administrator</option>
                </select>
              </Field>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={closeAddForm} className="adm-btn adm-btn-quiet">
                Cancel
              </button>
              <button type="submit" disabled={isSaving} className="adm-btn adm-btn-primary">
                {isSaving ? 'Creating…' : 'Create user'}
              </button>
            </div>
          </form>
        </Panel>
      ) : (
        <button type="button" onClick={() => setShowAddForm(true)} className="adm-btn adm-btn-primary">
          <Plus className="h-4 w-4" aria-hidden />
          New user
        </button>
      )}

      {users.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-12 text-center">
          <h2 className="text-base font-bold">No one else has a login yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-(--adm-muted)">
            You&rsquo;re signed in with the main administrator login. Create a user to give a colleague their own.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-(--adm-line) rounded-2xl bg-white px-5">
          {users.map((user) => {
            const isSelf = user.username === currentUsername;
            const displayName = user.name || user.username;
            return (
              <li key={user.id} className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:gap-6">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    aria-hidden
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold uppercase ${
                      user.active ? 'bg-(--adm-ink) text-white' : 'bg-(--adm-line) text-(--adm-muted)'
                    }`}
                  >
                    {displayName.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold">
                      {displayName}
                      {isSelf && <span className="font-normal text-(--adm-muted)"> (you)</span>}
                    </p>
                    <p className="truncate text-xs text-(--adm-muted)">
                      {user.username}
                      {user.email && `, ${user.email}`}
                    </p>
                  </div>
                </div>

                <p className="text-xs tabular-nums text-(--adm-muted) lg:w-44">
                  {user.active ? (
                    <span className="font-semibold text-[#0a6b34]">Active</span>
                  ) : (
                    <span className="font-semibold text-[#8f1216]">Suspended</span>
                  )}
                  <br />
                  Last sign-in: {formatDate(user.lastLoginAt)}
                </p>

                <div className="flex items-center gap-1">
                  <div className="mr-auto w-40 lg:mr-2">
                    <select
                      aria-label={`Role for ${displayName}`}
                      value={user.role}
                      disabled={isSelf}
                      onChange={(e) => changeRole(user, e.target.value as Role)}
                      className="adm-input disabled:opacity-60"
                      title={isSelf ? 'You cannot change your own role' : undefined}
                    >
                      <option value="editor">Editor</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => startReset(user)}
                    aria-label={`Reset password for ${displayName}`}
                    title="Reset password"
                    className="adm-icon-btn"
                  >
                    <KeyRound className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(user)}
                    disabled={isSelf}
                    aria-label={`${user.active ? 'Suspend' : 'Restore'} ${displayName}`}
                    title={isSelf ? 'You cannot suspend yourself' : user.active ? 'Suspend' : 'Restore access'}
                    className="adm-icon-btn"
                  >
                    <Power className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(user)}
                    disabled={isSelf}
                    aria-label={`Delete ${displayName}`}
                    title={isSelf ? 'You cannot delete your own account' : 'Delete'}
                    className="adm-icon-btn adm-icon-btn-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {resetTarget && (
        <Dialog
          title={`Reset password for ${resetTarget.name || resetTarget.username}`}
          busy={isResetting}
          onClose={() => setResetTarget(null)}
        >
          <div className="mt-4 space-y-4">
            <Notice tone="error" messages={resetErrors} />
            <Field
              id="reset-password"
              label="New password"
              hint="At least 8 characters, with a letter and a number"
            >
              <input
                id="reset-password"
                type="text"
                className="adm-input"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                autoComplete="off"
              />
            </Field>
            <button
              type="button"
              onClick={() => setResetPassword(generatePassword())}
              className="cursor-pointer rounded text-sm font-semibold underline underline-offset-2"
            >
              Generate a strong password
            </button>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              disabled={isResetting}
              className="adm-btn adm-btn-quiet"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmReset}
              disabled={isResetting || resetPassword.length < 8}
              className="adm-btn adm-btn-primary"
            >
              {isResetting ? 'Saving…' : 'Reset password'}
            </button>
          </div>
        </Dialog>
      )}

      {deleteTarget && (
        <Dialog title="Delete this user?" busy={isDeleting} onClose={() => setDeleteTarget(null)}>
          <p className="mt-3 text-sm leading-relaxed text-(--adm-muted)">
            <strong className="text-(--adm-text)">{deleteTarget.name || deleteTarget.username}</strong> will lose
            access straight away. You can&rsquo;t undo this. To block them for a while instead, suspend them.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
              className="adm-btn adm-btn-quiet"
            >
              Keep user
            </button>
            <button type="button" onClick={confirmDelete} disabled={isDeleting} className="adm-btn adm-btn-primary">
              {isDeleting ? 'Deleting…' : 'Delete user'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
