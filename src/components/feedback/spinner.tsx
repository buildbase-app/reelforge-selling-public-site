import { Loader2 } from '@/components/icons/lite';

/**
 * The site's one loading mark: the circle that turns (no pulse, design
 * rules), standing still under `prefers-reduced-motion`. Decorative: put
 * the words ("Saving…") beside it, or `label` for screen readers.
 */
export function Spinner({
  className = 'size-4',
  label,
}: {
  className?: string;
  /** Read out when there are no words beside it. */
  label?: string;
}) {
  return (
    <>
      <Loader2
        className={`shrink-0 animate-spin motion-reduce:animate-none ${className}`}
      />
      {label ? <span className="sr-only">{label}</span> : null}
    </>
  );
}

/**
 * A button's label while its action runs: the spinner over the words,
 * which stay (see-through, so the button keeps its name for screen
 * readers) so the button keeps its width and nothing on the
 * page moves. Put it inside a `relative` button with `aria-busy`.
 */
export function BusyLabel({
  busy,
  children,
}: {
  busy: boolean;
  children: React.ReactNode;
}) {
  if (!busy) return <>{children}</>;
  return (
    <>
      <span className="inline-flex items-center gap-2 opacity-0">
        {children}
      </span>
      <span className="absolute inset-0 flex items-center justify-center">
        <Spinner />
      </span>
    </>
  );
}
