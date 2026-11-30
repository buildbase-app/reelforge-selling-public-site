'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/feedback/spinner';
import { Input, inputClassName } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { PublicForm } from '@/lib/platform/forms';
import { buildFormPayload, inputType, submitErrors } from './form-payload';

/** The textarea looks like the inputs, in both themes (studio issue #729). */
const TEXTAREA = cn(inputClassName, 'h-auto min-h-24 py-2');

/**
 * The contact form, rendered from a BuildBase form's published fields and
 * submitted through the site's /api/public-forms route to the form's public
 * endpoint: the message lands in the console, where a workflow can email or
 * post it. Spam protection is BuildBase's: its
 * built-in check when the form asks for one, its content rules, and the
 * hidden `_hp` trap below.
 */
export function ContactForm({
  form,
  idPrefix = 'contact',
  submitLabel = 'Send message',
  sentMessage = 'Thanks, your message is on its way. We reply by email.',
}: {
  form: PublicForm;
  /** Keeps field ids unique when a page shows more than one form. */
  idPrefix?: string;
  submitLabel?: string;
  sentMessage?: string;
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [errors, setErrors] = useState<string[]>([]);
  const sent = useRef<HTMLParagraphElement>(null);
  // The form is replaced by the thanks: move focus there, so it is read and
  // keyboard users are not dropped to the top of the page (studio issue #747).
  useEffect(() => {
    if (state === 'sent') sent.current?.focus();
  }, [state]);
  // An error that names a field (BuildBase starts each with the field's
  // title) marks that field invalid and describes it.
  const errorFor = fieldErrors(form.fields, errors);
  const errorId = (i: number) => `${idPrefix}-error-${i}`;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    setState('sending');
    try {
      const body = buildFormPayload(
        form.fields,
        new FormData(event.currentTarget)
      );
      if (form.captcha === 'pow') body._captcha = await solveChallenge(form);
      const res = await fetch(`${form.endpoint}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setState('sent');
        return;
      }
      setErrors(submitErrors(await res.json().catch(() => null)));
    } catch {
      setErrors(['The message could not be sent. Try again, or email us.']);
    }
    setState('idle');
  }

  if (state === 'sent') {
    return (
      <p
        ref={sent}
        role="status"
        tabIndex={-1}
        className="text-foreground outline-none"
      >
        {sentMessage}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative space-y-4">
      {form.fields.map((field) => {
        const id = `${idPrefix}-${field.slug}`;
        const help = field.helpText ? `${id}-help` : undefined;
        const error = errorFor.get(field.slug);
        const invalid = error === undefined ? undefined : true;
        const describedBy =
          [help, error === undefined ? undefined : errorId(error)]
            .filter(Boolean)
            .join(' ') || undefined;
        if (field.type === 'bool') {
          return (
            <div key={field.slug} className="flex items-start gap-2">
              <input
                id={id}
                name={field.slug}
                type="checkbox"
                required={field.required}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                className="accent-primary mt-1 size-4 shrink-0"
              />
              <label htmlFor={id} className="text-sm">
                {field.title}
                {help && (
                  <span id={help} className="text-muted-foreground block">
                    {field.helpText}
                  </span>
                )}
              </label>
            </div>
          );
        }
        return (
          <div key={field.slug} className="space-y-1.5">
            <label htmlFor={id} className="text-sm font-medium">
              {field.title}
              {!field.required && (
                <span className="text-muted-foreground font-normal">
                  {' '}
                  (optional)
                </span>
              )}
            </label>
            {field.type === 'rich-text' ? (
              <textarea
                id={id}
                name={field.slug}
                required={field.required}
                rows={6}
                maxLength={field.max}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                className={TEXTAREA}
              />
            ) : (
              <Input
                id={id}
                name={field.slug}
                type={inputType(field.type)}
                required={field.required}
                maxLength={field.type === 'text' ? field.max : undefined}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                autoComplete={field.type === 'email' ? 'email' : undefined}
              />
            )}
            {help && (
              <p id={help} className="text-muted-foreground text-xs">
                {field.helpText}
              </p>
            )}
          </div>
        );
      })}

      {/* Bot trap: people never see it, screen readers and keyboards never
          reach it (inert, no label), and anything typed here is dropped
          (studio issue #746). */}
      <div
        inert
        aria-hidden="true"
        className="absolute size-px overflow-hidden [clip-path:inset(50%)]"
      >
        <input
          id={`${idPrefix}-hp`}
          name="_hp"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {/* One live region, always in the page, so every error is read. */}
      <div role="alert" aria-live="assertive">
        {errors.length > 0 && (
          <ul className="text-destructive space-y-1 text-sm">
            {errors.map((error, i) => (
              <li key={error} id={errorId(i)}>
                {error}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button
        type="submit"
        disabled={state === 'sending'}
        aria-busy={state === 'sending' || undefined}
      >
        {state === 'sending' ? (
          <>
            <Spinner /> Sending…
          </>
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  );
}

/**
 * Which error belongs to which field: BuildBase's messages start with the
 * field's title ("Email must be a valid email"). The longest title wins, so
 * "Order number" is not taken for "Order".
 */
export function fieldErrors(
  fields: PublicForm['fields'],
  errors: string[]
): Map<string, number> {
  const byTitle = [...fields].sort((a, b) => b.title.length - a.title.length);
  const out = new Map<string, number>();
  errors.forEach((error, i) => {
    const lower = error.toLowerCase();
    const field = byTitle.find((f) => {
      const title = f.title.toLowerCase();
      return (
        lower.startsWith(title) && /^[\s:,]/.test(lower.slice(title.length))
      );
    });
    if (field && !out.has(field.slug)) out.set(field.slug, i);
  });
  return out;
}

/** BuildBase's built-in check: find the number whose hash is the challenge. */
async function solveChallenge(form: PublicForm): Promise<string> {
  const res = await fetch(`${form.endpoint}/challenge`);
  if (!res.ok) throw new Error('No challenge');
  const c = (await res.json()) as {
    algorithm: string;
    challenge: string;
    maxnumber: number;
    salt: string;
    signature: string;
  };
  const encoder = new TextEncoder();
  for (let n = 0; n <= c.maxnumber; n++) {
    const digest = await crypto.subtle.digest(
      'SHA-256',
      encoder.encode(`${c.salt}${n}`)
    );
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    if (hex === c.challenge) {
      return btoa(
        JSON.stringify({
          algorithm: c.algorithm,
          challenge: c.challenge,
          number: n,
          salt: c.salt,
          signature: c.signature,
        })
      );
    }
  }
  throw new Error('No solution');
}
