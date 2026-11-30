'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

/**
 * A gallery card's media: the poster (AVIF with a JPEG fallback) and a muted
 * clip that loads nothing until it should play (`preload="none"`).
 *
 * - With a mouse, the clip plays while the card is hovered or focused.
 * - On touch screens, the card closest to the middle of the screen plays
 *   while at least 80% of it is visible; one clip plays at a time.
 * - With `prefers-reduced-motion: reduce` nothing plays on its own; the
 *   detail page has the player with its own controls.
 * - Every clip pauses while the tab is hidden.
 */

/**
 * The scroll-motion fallback (`@/lib/motion-fallback`), asked for from the
 * reel players because pages with reels are the pages that move, so no page
 * pays first-load JavaScript for it. It loads only where CSS scroll-driven
 * animations are missing (the module then checks reduced motion and
 * IntersectionObserver) and restarts on the current DOM on each call.
 */
let stopMotion: (() => void) | undefined;
function requestMotionFallback() {
  if (!window.CSS?.supports?.('animation-timeline: view()'))
    import('@/lib/motion-fallback').then((m) => {
      stopMotion?.();
      stopMotion = m.startMotionFallback();
    });
}

let current: HTMLVideoElement | null = null;

function claim(v: HTMLVideoElement) {
  if (current && current !== v) current.pause();
  current = v;
}

function canAutoplay(): boolean {
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export interface GalleryCardMedia {
  avif: string;
  jpg: string;
  mp4: string;
  webm: string;
  /** Read by screen readers. */
  label: string;
}

export function GalleryCardVideo({
  media,
  priority = false,
}: {
  media: GalleryCardMedia;
  priority?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);

  // The grid's rise-and-tilt fallback where CSS scroll-driven animations are
  // missing (src/lib/motion-fallback.ts).
  useEffect(requestMotionFallback, []);

  useEffect(() => {
    const v = ref.current;
    const card = v?.closest('[data-gallery-card]');
    if (!v || !card) return;
    let inView = false;
    const play = () => {
      if (!canAutoplay() || document.hidden) return;
      // The visitor paused this card's clip (studio issue #753).
      if (card.hasAttribute('data-clip-paused')) return;
      claim(v);
      v.play().catch(() => undefined);
    };
    const stop = () => v.pause();
    const hover = window.matchMedia?.('(hover: hover)').matches ?? false;
    const cleanups: (() => void)[] = [];
    if (hover) {
      card.addEventListener('pointerenter', play);
      card.addEventListener('pointerleave', stop);
      card.addEventListener('focusin', play);
      card.addEventListener('focusout', stop);
      cleanups.push(() => {
        card.removeEventListener('pointerenter', play);
        card.removeEventListener('pointerleave', stop);
        card.removeEventListener('focusin', play);
        card.removeEventListener('focusout', stop);
      });
    } else if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(
        ([e]) => {
          inView = !!e && e.intersectionRatio >= 0.8;
          if (inView) play();
          else stop();
        },
        { threshold: [0, 0.8], rootMargin: '-20% 0px -20% 0px' }
      );
      io.observe(card);
      cleanups.push(() => io.disconnect());
    }
    // The pause button below: stop now, or play again if still in view.
    const onClipToggle = () => {
      if (card.hasAttribute('data-clip-paused')) stop();
      else if (inView) play();
    };
    card.addEventListener('gl-clip-toggle', onClipToggle);
    cleanups.push(() =>
      card.removeEventListener('gl-clip-toggle', onClipToggle)
    );
    const onVisibility = () => document.hidden && stop();
    document.addEventListener('visibilitychange', onVisibility);
    cleanups.push(() =>
      document.removeEventListener('visibilitychange', onVisibility)
    );
    return () => cleanups.forEach((c) => c());
  }, []);

  return (
    <>
      <picture>
        <source srcSet={media.avif} type="image/avif" />
        <img
          src={media.jpg}
          alt=""
          width={360}
          height={640}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          className="gl-media"
        />
      </picture>
      <video
        ref={ref}
        muted
        playsInline
        loop
        preload="none"
        aria-label={media.label}
        width={720}
        height={1280}
        className="gl-media gl-video"
        data-shown={shown ? '' : undefined}
        onPlaying={() => setShown(true)}
      >
        <source src={media.webm} type='video/webm; codecs="vp9"' />
        <source src={media.mp4} type="video/mp4" />
      </video>
    </>
  );
}

/**
 * On touch screens a card's clip starts on its own when it scrolls into
 * view, so each card has a pause button (studio issue #753). It sits beside
 * the card's link, not inside it, and is hidden where clips only play on
 * hover or focus, or never play (reduced motion).
 */
export function GalleryClipToggle({ title }: { title: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={paused}
      aria-label={`Pause clip: ${title}`}
      className="gl-clip-toggle"
      onClick={(event) => {
        const card = event.currentTarget.closest('[data-gallery-card]');
        if (!card) return;
        const next = !paused;
        card.toggleAttribute('data-clip-paused', next);
        setPaused(next);
        card.dispatchEvent(new Event('gl-clip-toggle'));
      }}
    >
      {paused ? (
        <Play className="size-4" aria-hidden />
      ) : (
        <Pause className="size-4" aria-hidden />
      )}
    </button>
  );
}
