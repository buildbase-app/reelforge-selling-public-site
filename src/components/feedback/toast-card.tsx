'use client';

import { AlertCircle, Check, X } from '@/components/icons/lite';
import { Spinner } from './spinner';
import { dismissToast, type Toast } from './toast-store';

/**
 * The toasts themselves, loaded the first time one shows (or when the
 * browser is idle), so they add nothing to a page's first load: the public
 * pages have a JavaScript budget (AGENTS.md).
 */
export default function ToastList({ toasts }: { toasts: readonly Toast[] }) {
  return (
    <>
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} />
      ))}
    </>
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
