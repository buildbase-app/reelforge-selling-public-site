'use client';

import { useId, useState } from 'react';
import { Link } from '@/i18n/link';
import { CONSENT_COPY, consentParts } from './consent-copy';

/**
 * The boxes a buyer ticks before an order exists (studio issues #565,
 * #768): an unticked "I agree to the licence (version …), the terms of
 * service and the refund policy", each linked, above every paid Buy button;
 * on the free Personal card the same box without the refund policy, and a
 * second one, "I'll use this key only for purposes the Personal licence allows
 * (noncommercial use).".
 * `children` gets whether every box is ticked and draws the button, which
 * stays disabled until they are. The words come from `CONSENT_COPY`.
 *
 * The links open in a new tab, so reading a document keeps the ticks. Kept
 * small (no icons, no SDK) because the provider-free cards load it too.
 */
export function PurchaseConsent({
  free,
  children,
}: {
  free: boolean;
  children: (agreed: boolean) => React.ReactNode;
}) {
  const [terms, setTerms] = useState(false);
  const [noncommercial, setNoncommercial] = useState(false);
  const agreed = terms && (!free || noncommercial);
  return (
    <div className="flex flex-col gap-3">
      <ConsentBox
        checked={terms}
        onChange={setTerms}
        marker="data-terms-consent"
      >
        <ConsentSentence
          template={free ? CONSENT_COPY.agreeFree : CONSENT_COPY.agreePaid}
        />
      </ConsentBox>
      {free && (
        <ConsentBox
          checked={noncommercial}
          onChange={setNoncommercial}
          marker="data-noncommercial-consent"
        >
          {CONSENT_COPY.noncommercial}
        </ConsentBox>
      )}
      {children(agreed)}
    </div>
  );
}

function ConsentBox({
  checked,
  onChange,
  marker,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  marker: 'data-terms-consent' | 'data-noncommercial-consent';
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-2">
      <input
        id={id}
        type="checkbox"
        required
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        {...{ [marker]: '' }}
        className="accent-primary mt-0.5 size-4 shrink-0 dark:[color-scheme:dark]"
      />
      <label htmlFor={id} className="text-sm leading-snug">
        {children}
      </label>
    </div>
  );
}

function ConsentSentence({ template }: { template: string }) {
  return (
    <>
      {consentParts(template).map((part, i) =>
        part.link ? (
          <Link
            key={i}
            href={part.href}
            target="_blank"
            rel="noopener"
            className="underline underline-offset-2"
          >
            {part.text}
          </Link>
        ) : (
          part.text
        )
      )}
    </>
  );
}
