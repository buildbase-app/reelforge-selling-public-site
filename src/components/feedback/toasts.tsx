'use client';

import { useSyncExternalStore } from 'react';
import { AlertCircle, Check, X } from '@/components/icons/lite';
import { Spinner } from './spinner';
import {
  dismissToast,
  getServerToasts,
  getToasts,
  subscribeToasts,
  type Toast,
} from './toast-store';

/**
 * Draws the toasts (./toast-store.ts): bottom centre on a phone, bottom
 * right from `sm`. Two live regions are always on the page, so a toast is
 * read out the moment it appears: a polite one for "Copied" and "Saved",
 * an assertive one (`role="alert"`) for errors. Mounted once, in the locale
 * layout; no dependencies beyond the site's own icons.
 */
export function Toasts() {
  const toasts = useSyncExternalStore(
    subscribeToasts,
    getToasts,
    getServerToasts
  );
  const errors = toasts.filter((t) => t.tone === 'error');
  const others = toasts.filter((t) => t.tone !== 'error');
  return (
    <div
      data-toasts=""
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end"
    >
      <div
        role="status"
        aria-live="polite"
        className="flex w-full flex-col items-center gap-2 sm:items-end"
      >
        {others.map((t) => (
          <ToastCard key={t.id} toast={t} />
        ))}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        className="flex w-full flex-col items-center gap-2 sm:items-end"
      >
        {errors.map((t) => (
          <ToastCard key={t.id} toast={t} />
        ))}
      </div>
    </div>
  );
}

function ToastIcon({ tone }: { tone: Toast['tone'] }) {
  return tone === 'loading' ? (
    <Spinner className="text-muted-foreground size-4" />
  ) : tone === 'error' ? (
    <AlertCircle className="text-destructive size-4 shrink-0" />
  ) : tone === 'success' ? (
    <Check className="text-success size-4 shrink-0" />
  ) : null;
}

function ToastCard({ toast }: { toast: Toast }) {
  return (
    <div
      data-toast={toast.tone}
      className="bg-popover text-popover-foreground animate-in fade-in-0 slide-in-from-bottom-2 pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-md border px-4 py-3 text-sm shadow-md motion-reduce:animate-none"
    >
      <span className="mt-0.5">
        <ToastIcon tone={toast.tone} />
      </span>
      <p className="min-w-0 flex-1 leading-snug break-words">{toast.message}</p>
      {toast.action ? (
        <button
          type="button"
          onClick={() => {
            dismissToast(toast.id);
            toast.action?.onClick();
          }}
          className="shrink-0 font-medium underline underline-offset-4"
        >
          {toast.action.label}
        </button>
      ) : null}
      {toast.tone !== 'loading' ? (
        <button
          type="button"
          onClick={() => dismissToast(toast.id)}
          aria-label="Close"
          className="text-muted-foreground hover:text-foreground -m-1 shrink-0 rounded p-1"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
