'use client';

import { useId, useState } from 'react';
import { NONCOMMERCIAL_CONSENT } from './free-claim';

/**
 * The free Personal card's promise (studio issue #768): an unticked box,
 * "I'll use this key for noncommercial purposes only.", above "Get it
 * free". `children` gets whether it is ticked and draws the button, which
 * stays disabled until it is. Kept small (no icons, no SDK) because the
 * provider-free cards load it too.
 */
export function NoncommercialConsent({
  children,
}: {
  children: (agreed: boolean) => React.ReactNode;
}) {
  const id = useId();
  const [agreed, setAgreed] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <input
          id={id}
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          data-noncommercial-consent
          className="accent-primary mt-0.5 size-4 shrink-0 dark:[color-scheme:dark]"
        />
        <label htmlFor={id} className="text-sm leading-snug">
          {NONCOMMERCIAL_CONSENT}
        </label>
      </div>
      {children(agreed)}
    </div>
  );
}
