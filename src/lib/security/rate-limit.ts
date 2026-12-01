import { getCloudflareContext } from '@opennextjs/cloudflare';
import { logger } from '@/lib/logger';
import { clientIp } from './client-ip';

/**
 * Per-visitor rate limits for the API routes anyone can call without
 * signing in. Hardening from the pre-launch security review (issue #112).
 *
 * The limits are Cloudflare Workers rate limiting bindings (`ratelimits` in
 * wrangler.jsonc), keyed by the visitor's IP from `CF-Connecting-IP`, which
 * Cloudflare's edge sets and a client cannot. Counting is per Cloudflare
 * location and approximate, which is enough to stop one visitor hammering a
 * route; it is not a quota.
 *
 * Why it matters most for the forms: BuildBase rate-limits form submissions
 * per IP, and every submission this site passes on arrives from the
 * Worker's one address, so without a limit here one visitor could use up
 * that allowance for everyone.
 *
 * Fails open: with no binding (local `next dev`, tests) or no visitor IP the
 * call goes ahead, so a missing binding never takes a form or sign-in down.
 */

/** The rate limiters, by binding name in wrangler.jsonc. */
export type RateLimitBucket = 'RL_FORMS' | 'RL_AUTH' | 'RL_PUBLIC';

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

function limiter(bucket: RateLimitBucket): RateLimiter | null {
  try {
    const env = getCloudflareContext().env as unknown as Record<
      string,
      unknown
    >;
    const binding = env[bucket] as RateLimiter | undefined;
    return binding && typeof binding.limit === 'function' ? binding : null;
  } catch {
    return null;
  }
}

/** Set once the missing-binding warning has been logged in this process. */
let warnedMissingBinding = false;

/**
 * A missing binding still fails open, but says so once per process start,
 * so a Worker deployed without its `ratelimits` shows it in the logs
 * (studio issue #888).
 */
function warnMissingBindingOnce(bucket: RateLimitBucket): void {
  if (warnedMissingBinding) return;
  warnedMissingBinding = true;
  logger.warn('Rate limit binding missing; requests are not limited', {
    bucket,
  });
}

/** Seconds a refused caller is told to wait (the binding's period). */
export const RETRY_AFTER_SECONDS = 60;

/**
 * A 429 when this visitor is over the bucket's limit, or null to go ahead.
 * `scope` keeps routes that share a bucket from sharing a count.
 */
export async function rateLimit(
  request: Request,
  bucket: RateLimitBucket,
  scope: string
): Promise<Response | null> {
  const ip = clientIp(request.headers);
  if (!ip) return null;
  const rl = limiter(bucket);
  if (!rl) {
    warnMissingBindingOnce(bucket);
    return null;
  }
  let success = true;
  try {
    ({ success } = await rl.limit({ key: `${scope}:${ip}` }));
  } catch (error) {
    logger.warn('Rate limiter unavailable', {
      bucket,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
  if (success) return null;
  logger.warn('Rate limit reached', { bucket, scope });
  return Response.json(
    {
      success: false,
      message: 'Too many requests. Wait a minute and try again.',
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(RETRY_AFTER_SECONDS),
        'Cache-Control': 'no-store',
      },
    }
  );
}
