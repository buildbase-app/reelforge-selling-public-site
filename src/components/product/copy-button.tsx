'use client';

import { useState } from 'react';
import { AlertCircle, Check, Copy } from '@/components/icons/lite';
import { toast } from '@/components/feedback/toast-store';

export const COPIED = 'Copied to clipboard';
export const COPY_FAILED =
  "Couldn't copy. Your browser blocked it: select the text and copy it yourself.";

/**
 * Copies `text`, says "Copied" on the button for two seconds and in a
 * toast (read out), or that copying failed (issue #133).
 * It takes its text colour from where it sits (the stage or the page), with
 * a hairline in the same colour.
 * `goal` and `goalProps` become `data-bb-goal` attributes, which BuildBase
 * tracking counts on click (no tracking code imported here).
 */
export function CopyButton({
  text,
  label = 'Copy',
  ariaLabel,
  goal,
  goalProps = {},
  className,
}: {
  text: string;
  label?: string;
  /** Accessible name when the visible label is too short to say what is copied. */
  ariaLabel?: string;
  goal?: string;
  goalProps?: Record<string, string>;
  className?: string;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const goalAttrs = goal
    ? Object.fromEntries([
        ['data-bb-goal', goal],
        ...Object.entries(goalProps).map(([k, v]) => [`data-bb-goal-${k}`, v]),
      ])
    : {};

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
      toast.success(COPIED);
    } catch {
      setState('failed');
      toast.error(COPY_FAILED);
    }
    window.setTimeout(() => setState('idle'), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={ariaLabel}
      {...goalAttrs}
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-current/20 px-3 text-xs font-medium transition-colors hover:bg-current/10 ${className ?? ''}`}
    >
      {state === 'copied' ? (
        <Check className="h-3.5 w-3.5" />
      ) : state === 'failed' ? (
        <AlertCircle className="h-3.5 w-3.5" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      <span>
        {state === 'copied'
          ? 'Copied'
          : state === 'failed'
            ? "Couldn't copy"
            : label}
      </span>
    </button>
  );
}
