/**
 * Toasts: short messages that say an action worked ("Copied", "Saved") or
 * failed, with an optional button to try again (issue #133). A tiny store
 * with no dependencies, so the public pages can use it without loading a
 * toast library; `<Toasts />` (./toasts.tsx), mounted once in the locale
 * layout, draws them in live regions.
 */
export type ToastTone = 'success' | 'error' | 'info' | 'loading';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
  action?: ToastAction;
}

export interface ToastOptions {
  action?: ToastAction;
  /** Milliseconds before it closes; 0 keeps it until closed. */
  duration?: number;
}

/** Success and info close after 4 s; errors and loading stay until closed. */
export const TOAST_DURATION: Record<ToastTone, number> = {
  success: 4000,
  info: 4000,
  error: 0,
  loading: 0,
};

/** At most this many show at once; the oldest goes first. */
export const MAX_TOASTS = 3;

let toasts: readonly Toast[] = [];
let nextId = 1;
const timers = new Map<number, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function emit(next: readonly Toast[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

function schedule(id: number, ms: number) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  if (ms > 0)
    timers.set(
      id,
      setTimeout(() => dismissToast(id), ms)
    );
}

function show(tone: ToastTone, message: string, options: ToastOptions = {}) {
  const id = nextId++;
  const toast: Toast = { id, tone, message, action: options.action };
  // The same words again replace the earlier toast instead of stacking.
  const rest = toasts.filter(
    (t) => !(t.message === message && t.tone === tone)
  );
  for (const t of toasts) if (!rest.includes(t)) schedule(t.id, 0);
  const next = [...rest, toast];
  for (const t of next.slice(0, Math.max(0, next.length - MAX_TOASTS))) {
    schedule(t.id, 0);
  }
  emit(next.slice(-MAX_TOASTS));
  schedule(id, options.duration ?? TOAST_DURATION[tone]);
  return id;
}

export const toast = {
  success: (message: string, options?: ToastOptions) =>
    show('success', message, options),
  error: (message: string, options?: ToastOptions) =>
    show('error', message, options),
  info: (message: string, options?: ToastOptions) =>
    show('info', message, options),
  /** Stays until `dismissToast(id)`: dismiss it when the work ends. */
  loading: (message: string, options?: ToastOptions) =>
    show('loading', message, options),
};

export function dismissToast(id: number) {
  schedule(id, 0);
  if (toasts.some((t) => t.id === id)) {
    emit(toasts.filter((t) => t.id !== id));
  }
}

export function getToasts(): readonly Toast[] {
  return toasts;
}

const NONE: readonly Toast[] = [];
export function getServerToasts(): readonly Toast[] {
  return NONE;
}

export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** For tests: forget every toast. */
export function resetToasts() {
  for (const id of timers.keys()) schedule(id, 0);
  emit([]);
}
