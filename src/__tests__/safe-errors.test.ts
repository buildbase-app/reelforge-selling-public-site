// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  loggableEventType,
  preferencesFailure,
} from '@/lib/security/safe-errors';

vi.mock('server-only', () => ({}));

/**
 * Pre-launch security review (issue #112): API answers carry no internal
 * error text, and log lines carry no free text from a request body.
 */

describe('loggableEventType', () => {
  it('keeps the SDK event names', () => {
    for (const name of [
      'user:updated',
      'workspace:user-role-changed',
      'workspace:invitation-sent',
      'client:sign-in-failed',
    ]) {
      expect(loggableEventType(name)).toBe(name);
    }
  });

  it('replaces anything else with "invalid"', () => {
    for (const name of [
      '',
      'user:updated\nlevel=error msg="forged line"',
      'x'.repeat(200),
      '<script>',
      'User:Updated',
    ]) {
      expect(loggableEventType(name)).toBe('invalid');
    }
  });
});

describe('preferencesFailure', () => {
  it('passes a 4xx refusal on with its message', async () => {
    const err = Object.assign(new Error('Not a member'), { status: 403 });
    const res = preferencesFailure(err);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'Not a member' });
  });

  it('answers a required event with 409', () => {
    const err = Object.assign(new Error('required'), {
      code: 'NOTIFICATION_PREFERENCE_REQUIRED',
    });
    expect(preferencesFailure(err).status).toBe(409);
  });

  it('hides the text of a server or network error', async () => {
    for (const err of [
      Object.assign(new Error('connect ECONNREFUSED 10.0.0.5:5432'), {
        status: 502,
      }),
      new Error('D1_ERROR: no such table: User'),
      Object.assign(new Error('odd'), { status: 0 }),
    ]) {
      const res = preferencesFailure(err);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: 'Preferences unavailable' });
    }
  });
});

describe('/api/health?deep=true', () => {
  it('reports the database down without its error text', async () => {
    vi.resetModules();
    vi.doMock('@/lib/db', () => ({
      prisma: {
        $queryRaw: async () => {
          throw new Error('D1_ERROR: binding DB not found on host x.internal');
        },
      },
    }));
    const { GET } = await import('@/app/api/health/route');
    const res = await GET(new Request('http://localhost/api/health?deep=true'));
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.checks.database).toEqual({ status: 'down' });
    expect(JSON.stringify(body)).not.toContain('D1_ERROR');
  });
});
