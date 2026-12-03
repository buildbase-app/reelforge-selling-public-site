/**
 * The BuildBase affiliate program people join at /dashboard/affiliate
 * (issue #185), or undefined while none is set. Read from process.env, not
 * `@/env`, so a client page can use it without zod.
 */
export const AFFILIATE_PROGRAM_ID =
  process.env.NEXT_PUBLIC_BUILDBASE_AFFILIATE_PROGRAM_ID?.trim() || undefined;

/** The dashboard page of the program. */
export const AFFILIATE_PATH = '/dashboard/affiliate';
