'use client';

import {
  lazy,
  Suspense,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react';

const subscribe = () => () => {};

/**
 * A component loaded with `import()` and rendered in the browser only, like
 * `next/dynamic` with `ssr: false`, on React's own `lazy` and `Suspense`.
 * `next/dynamic` adds about 1.4 KB gzip to every chunk that uses it, and
 * the public pages' first load has several (studio issue #79). The server
 * and the hydrating render show `fallback`; the component loads right
 * after hydration.
 *
 * A chunk that fails to load (a blocker, a dropped connection, a deploy
 * that replaced it) renders `fallback` instead of throwing: a thrown
 * `ChunkLoadError` would reach the page's error boundary and take the whole
 * page down, sign-in with it, because the tracking chunk could not load
 * (studio issue #596). The failure is not cached: the next render tries
 * the import again, so sign-in can still load on a later press.
 */
export function clientOnly<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
  fallback: ReactNode = null
) {
  const Failed = () => fallback;
  const attempt = () =>
    lazy(() =>
      load().catch((error: unknown) => {
        Lazy = attempt();
        if (process.env.NODE_ENV !== 'production') {
          console.warn('clientOnly: chunk failed to load', error);
        }
        return { default: Failed as ComponentType<P> };
      })
    );
  let Lazy = attempt();
  function ClientOnly(props: P) {
    const hydrated = useSyncExternalStore(
      subscribe,
      () => true,
      () => false
    );
    if (!hydrated) return fallback;
    return (
      <Suspense fallback={fallback}>
        <Lazy {...props} />
      </Suspense>
    );
  }
  return ClientOnly;
}
