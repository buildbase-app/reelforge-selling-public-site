import { NextResponse } from 'next/server';

/**
 * What an API route may echo back or write to a log. Hardening from the
 * pre-launch security review (issue #112): no upstream or internal error
 * text in answers, and no free text from a request body in log lines.
 */

/**
 * The event name as it may appear in a log line. `/api/events` takes
 * whatever the browser sent, so anything that isn't a short
 * `word:word-word` name is logged as `invalid`, never as given.
 */
const EVENT_NAME = /^[a-z][a-z0-9-]{0,31}(?::[a-z0-9-]{1,32}){0,2}$/;

export function loggableEventType(value: string): string {
  return EVENT_NAME.test(value) ? value : 'invalid';
}

/**
 * A failed BuildBase call in `/api/notifications/preferences`, answered:
 * a 4xx refusal keeps its status and message (it tells the member what to
 * change; a required event is a 409). Anything else is a 500 with a fixed
 * message, so a server or network error's text never reaches the browser.
 */
export function preferencesFailure(error: unknown): NextResponse {
  const e = error as { status?: unknown; code?: unknown } | null;
  const status =
    e?.code === 'NOTIFICATION_PREFERENCE_REQUIRED'
      ? 409
      : typeof e?.status === 'number' && e.status >= 400 && e.status < 500
        ? e.status
        : 500;
  const message =
    status < 500 && error instanceof Error
      ? error.message
      : 'Preferences unavailable';
  return NextResponse.json({ error: message }, { status });
}
