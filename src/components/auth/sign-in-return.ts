'use client';

import { toast } from '@/components/feedback/toast-store';
import {
  isSignInReturn,
  SIGNED_OUT,
  SIGNED_OUT_PARAM,
} from './sign-in-return-url';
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
export const SIGN_IN_RETURN_TIMEOUT_MS = 20_000;

export { isSignInReturn, SIGNED_OUT, SIGNED_OUT_PARAM };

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
let signOutFailed = false;
const signOutListeners = new Set<() => void>();
function emitSignOut() {
  for (const listener of signOutListeners) listener();
}
export function setSigningOut(value: boolean): void {
  signingOut = value;
  if (value) signOutFailed = false;
  emitSignOut();
}
export function isSigningOut(): boolean {
  return signingOut;
}
/**
 * Sign-out didn't finish: the page has already dropped the session while
 * the site's cookie stays. The dashboard says so (and offers a reload)
 * instead of "Signing you out…".
 */
export function setSignOutFailed(): void {
  signOutFailed = true;
  emitSignOut();
}
export function didSignOutFail(): boolean {
  return signOutFailed;
}
export function onSignOutChange(listener: () => void): () => void {
  signOutListeners.add(listener);
  return () => {
    signOutListeners.delete(listener);
  };
}
