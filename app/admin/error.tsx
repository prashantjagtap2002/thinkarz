'use client';

import { useEffect } from 'react';
import Link from 'next/link';

// Admin-scoped error boundary. The public one lives in app/(site)/error.tsx and
// no longer wraps this section, so without this an admin error would escalate
// all the way to global-error.
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled admin route error:', error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <h1 className="text-2xl font-extrabold tracking-tight">This page didn&rsquo;t load</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-(--adm-muted)">
        Something went wrong while loading it. Try again, and if it keeps happening, check that the
        database is online.
      </p>
      <div className="mt-6 flex gap-2">
        <Link href="/admin" className="adm-btn adm-btn-quiet">
          Go to inventory
        </Link>
        <button type="button" onClick={() => reset()} className="adm-btn adm-btn-primary">
          Try again
        </button>
      </div>
    </div>
  );
}
