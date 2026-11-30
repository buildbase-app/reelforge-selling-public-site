/**
 * A sign-in that never left the page (10 seconds, then "Sign-in didn't
 * start"): the SDK's full-screen "Redirecting..." layer would stay over the
 * page and take every click. While this mark is on the page, globals.css
 * hides it (issue #133). Kept apart from ./auth-island so the buttons'
 * tests mock one and not the other.
 */
const ATTR = 'data-sign-in-stalled';

export function markSignInStall(): void {
  document.documentElement.setAttribute(ATTR, '');
}

/** A new sign-in start: the SDK's layer may show again. */
export function clearSignInStall(): void {
  document.documentElement.removeAttribute(ATTR);
}
