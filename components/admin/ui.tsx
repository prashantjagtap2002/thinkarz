'use client';

import { useEffect, useRef } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`adm-wordmark ${className}`} role="img" aria-label="Thinkarz">
      <span aria-hidden>THIN</span>
      <b aria-hidden>K</b>
      <span aria-hidden>ARZ</span>
    </span>
  );
}

export function NumberPlate({ number, fuel }: { number: string; fuel?: string }) {
  return (
    <span className={`adm-plate ${fuel === 'EV' ? 'adm-plate-ev' : ''}`}>
      <span>{number}</span>
    </span>
  );
}

export function Panel({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-base font-bold tracking-tight">{title}</h2>
        {aside && <div className="text-xs text-(--adm-muted)">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

export function Field({
  id,
  label,
  hint,
  className = '',
  children,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="adm-label">
        {label}
      </label>
      {children}
      {hint && <span className="adm-hint">{hint}</span>}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full cursor-pointer items-start justify-between gap-4 rounded-lg py-3 text-left"
    >
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-(--adm-muted)">{description}</span>
      </span>
      <span
        aria-hidden
        className={`mt-0.5 flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors ${
          checked ? 'bg-(--adm-red)' : 'bg-(--adm-line-strong)'
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-4' : ''
          }`}
        />
      </span>
    </button>
  );
}

export function Notice({
  tone,
  messages,
  onDismiss,
}: {
  tone: 'error' | 'success';
  messages: string[];
  onDismiss?: () => void;
}) {
  if (messages.length === 0) return null;
  const Icon = tone === 'error' ? AlertCircle : CheckCircle2;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm font-medium ${
        tone === 'error' ? 'bg-[#fdecec] text-[#8f1216]' : 'bg-[#e6f4ec] text-[#0a5a2d]'
      }`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        {messages.map((message) => (
          <p key={message}>{message}</p>
        ))}
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss" className="cursor-pointer rounded p-0.5">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Native <dialog>: focus trapping, Escape and inert background come built in. */
export function Dialog({
  title,
  busy = false,
  onClose,
  children,
}: {
  title: string;
  busy?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="adm-dialog"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onMouseDown={(e) => {
        // Only the backdrop reports the dialog itself as the target.
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="p-6">
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
