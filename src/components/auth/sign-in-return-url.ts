import { isAuthCallback } from '@/lib/auth-callback';

/**
 * The parts of ./sign-in-return.ts every page needs at load, kept apart so
 * the public pages load the rest only on a sign-in return (AGENTS.md,
 * JavaScript budget).
 */

/** The query the home page shows "You're signed out." for, once. */
export const SIGNED_OUT_PARAM = 'signed_out';
export const SIGNED_OUT = "You're signed out.";

/** A sign-in return: the address carries the hosted page's code. */
export function isSignInReturn(search: string): boolean {
  try {
    return isAuthCallback(search) && new URLSearchParams(search).has('code');
  } catch {
    return false;
  }
}
