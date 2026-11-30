'use client';

import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import {
  getServerToasts,
  getToasts,
  subscribeToasts,
  type Toast,
} from './toast-store';

const loadList = () => import('./toast-card');
const ToastList = lazy(loadList);

/**
 * Draws the toasts (./toast-store.ts): bottom centre on a phone, bottom
 * right from `sm`. Two live regions are always on the page, so a toast is
 * read out the moment it appears: a polite one for "Copied" and "Saved",
 * an assertive one (`role="alert"`) for errors. Mounted once, in the locale
 * layout. The cards load when the browser is idle, or with the first toast
 * (./toast-card.tsx), so the regions are all a page loads up front.
 */
export function Toasts() {
  const toasts = useSyncExternalStore(
    subscribeToasts,
    getToasts,
    getServerToasts
  );
  useEffect(() => {
    const idle =
      window.requestIdleCallback ?? ((cb) => window.setTimeout(cb, 2000));
    idle(() => void loadList());
  }, []);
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
        <List toasts={others} />
      </div>
      <div
        role="alert"
        aria-live="assertive"
        className="flex w-full flex-col items-center gap-2 sm:items-end"
      >
        <List toasts={errors} />
      </div>
    </div>
  );
}

function List({ toasts }: { toasts: readonly Toast[] }) {
  if (toasts.length === 0) return null;
  return (
    <Suspense fallback={null}>
      <ToastList toasts={toasts} />
    </Suspense>
  );
}
