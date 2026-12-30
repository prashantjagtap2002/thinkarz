'use client';

import { FormEvent, Suspense, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Field, Notice, Wordmark } from '@/components/admin/ui';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      setIsLoading(false);

      if (!res.ok) {
        setError('That username and password don’t match. Please try again.');
        return;
      }

      // Only follow in-console redirects, so a crafted ?next= link cannot send a
      // freshly signed-in admin to another site.
      const next = searchParams.get('next') ?? '';
      router.push(/^\/admin(\/|$)/.test(next) ? next : '/admin');
      router.refresh();
    } catch {
      setIsLoading(false);
      setError('Could not reach the server. Check your connection and try again.');
    }
  }

  return (
    <div className="grid min-h-screen grid-rows-[13rem_1fr] sm:grid-rows-[18rem_1fr] lg:grid-cols-[1.35fr_1fr] lg:grid-rows-1">
      <div className="relative">
        <Image
          src="/images/showroom.jpg"
          alt="The Thinkarz showroom"
          fill
          priority
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="object-cover object-[57%_42%]"
        />
      </div>

      <div className="flex flex-col bg-white px-6 py-8 sm:px-12 lg:px-16">
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
          <Wordmark className="text-2xl!" />
          <h1 className="mt-8 text-2xl font-extrabold tracking-tight">Sign in to manage your showroom</h1>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <Notice tone="error" messages={[error]} />}

            <Field id="username" label="Username">
              <input
                id="username"
                type="text"
                className="adm-input"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                required
              />
            </Field>

            <Field id="password" label="Password">
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="adm-input"
                  style={{ paddingRight: '3rem' }}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-(--adm-muted) hover:text-(--adm-text)"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            <button type="submit" disabled={isLoading} className="adm-btn adm-btn-primary min-h-11! w-full">
              {isLoading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <Link
            href="/"
            className="mt-8 inline-flex items-center gap-1.5 self-start rounded text-sm font-semibold text-(--adm-muted) hover:text-(--adm-text)"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to the website
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
