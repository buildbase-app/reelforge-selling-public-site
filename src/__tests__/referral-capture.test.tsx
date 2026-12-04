import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';

/**
 * Affiliate links (issue #185): a public page keeps the referral from
 * `?ref=CODE`, and a page without one never loads the tracking module.
 */

const captureReferral = vi.fn(async () => null);
vi.mock('@buildbase/sdk/tracking', () => ({ captureReferral }));

import {
  ReferralCapture,
  referralOrgId,
} from '@/components/tracking/referral-capture';
import { environmentId } from '@buildbase/sdk';

describe('ReferralCapture', () => {
  beforeEach(() => captureReferral.mockClear());
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('captures the referral when the address has ?ref=', async () => {
    window.history.replaceState(null, '', '/pricing?ref=ALEX20');
    render(<ReferralCapture />);
    await waitFor(() => expect(captureReferral).toHaveBeenCalledTimes(1));
    const [options] = captureReferral.mock.calls[0] as unknown as [
      { serverUrl: string; orgId: string },
    ];
    expect(options.serverUrl).toMatch(/^https?:\/\//);
    expect(options).toHaveProperty('orgId');
  });

  it('does nothing without a code', async () => {
    window.history.replaceState(null, '', '/pricing?utm_source=x');
    render(<ReferralCapture />);
    await new Promise((r) => setTimeout(r, 20));
    expect(captureReferral).not.toHaveBeenCalled();
  });

  it('uses the same environment id as the provider and checkout', () => {
    for (const env of [undefined, 'production', 'fsyqdskf']) {
      expect(referralOrgId('6b01478bb42d2c444e99fcd8', env)).toBe(
        environmentId('6b01478bb42d2c444e99fcd8', env)
      );
    }
    expect(referralOrgId('org', 'fsyqdskf')).toBe('org-fsyqdskf');
  });

  it('ignores a `ref` on the signed-in dashboard, where no affiliate link points', async () => {
    for (const path of [
      '/dashboard/orders?ref=91ad9b16deff4236',
      '/de/dashboard/orders?ref=abc',
      '/dashboard?ref=ALEX20',
    ]) {
      window.history.replaceState(null, '', path);
      render(<ReferralCapture />);
    }
    await new Promise((r) => setTimeout(r, 20));
    expect(captureReferral).not.toHaveBeenCalled();
  });

  it('still captures on a page whose name only starts like the dashboard', async () => {
    window.history.replaceState(null, '', '/dashboards-guide?ref=ALEX20');
    render(<ReferralCapture />);
    await waitFor(() => expect(captureReferral).toHaveBeenCalledTimes(1));
  });

  it('is part of the public site frame, and only there', async () => {
    const fs = await import('node:fs');
    const shell = fs.readFileSync(
      'src/components/marketing/marketing-shell.tsx',
      'utf8'
    );
    // Once, inside the provider-free branch: the store pages pass `auth`
    // and get it from the (app) layout, so /pricing captures once.
    expect(shell.split('<ReferralCapture />')).toHaveLength(2);
    const publicOnly = shell.slice(shell.indexOf('{auth === undefined && ('));
    expect(publicOnly).toContain('<ReferralCapture />');
  });

  it('runs on the store pages too, where affiliate links land', async () => {
    const fs = await import('node:fs');
    const layout = fs.readFileSync('src/app/[locale]/(app)/layout.tsx', 'utf8');
    expect(layout).toContain('<ReferralCapture />');
  });
});
