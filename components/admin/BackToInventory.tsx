import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export function BackToInventory() {
  return (
    <Link
      href="/admin"
      className="inline-flex min-h-8 items-center gap-1.5 rounded text-sm font-semibold text-(--adm-muted) hover:text-(--adm-text)"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      Inventory
    </Link>
  );
}
