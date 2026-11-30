'use client';

import { toast } from '@/components/feedback/toast-store';
import { isAuthCallback } from '@/lib/auth-callback';
import {
  isSignInUnfinished,
  markSignInUnfinished,
  onSignInUnfinishedChange,
} from './token-exchange';

/**
 * Back from BuildBase's hosted sign-in (issue #133): from the moment the
 * page sees the sign-in code until the session is known, a "Signing you
 * in…" banner shows (`<SignInReturnBanner />`), then "You're signed in."
 * On failure the banner gives way to "Sign-in didn't finish" (with "Sign in
 * again", ./sign-in-unfinished.tsx). A return that is neither confirmed nor
 * refused within `SIGN_IN_RETURN_TIMEOUT_MS` counts as unfinished, so the
 * banner never spins forever.
 */
export const SIGNING_IN = 'Signing you in…';
export const SIGNED_IN = "You're signed in.";
export const SIGNED_OUT = "You're signed out.";
export const SIGN_IN_RETURN_TIMEOUT_MS = 20_000;

/** The query the home page shows "You're signed out." for, once. */
export const SIGNED_OUT_PARAM = 'signed_out';

let pending = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let unsubscribe: (() => void) | undefined;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (pending === next) return;
  pending = next;
  if (!next) {
    clearTimeout(timer);
    unsubscribe?.();
    unsubscribe = undefined;
  }
  for (const listener of listeners) listener();
}

/** A sign-in return: the address carries the hosted page's code. */
export function isSignInReturn(search: string): boolean {
  try {
    return isAuthCallback(search) && new URLSearchParams(search).has('code');
  } catch {
    return false;
  }
}

/** Shows the banner; called once, when the page sees the code. */
export function beginSignInReturn(): void {
  if (pending) return;
  set(true);
  // The exchange failed or the SDK refused the return: the unfinished
  // notice takes over from the banner.
  unsubscribe = onSignInUnfinishedChange(() => {
    if (isSignInUnfinished()) set(false);
  });
  timer = setTimeout(() => {
    if (pending) markSignInUnfinished();
  }, SIGN_IN_RETURN_TIMEOUT_MS);
}

/** The session is known: the banner goes and "You're signed in." shows. */
export function finishSignInReturn(): void {
  if (!pending) return;
  set(false);
  toast.success(SIGNED_IN);
}

export function isSignInReturnPending(): boolean {
  return pending;
}

export function onSignInReturnChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** For tests. */
export function resetSignInReturn(): void {
  set(false);
}

/**
 * Sign-out in progress: the dashboard must not send the visitor to sign in
 * again the moment the session ends (it goes to the home page instead).
 */
let signingOut = false;
export function setSigningOut(value: boolean): void {
  signingOut = value;
}
export function isSigningOut(): boolean {
  return signingOut;
}
