import BuildBase from '@buildbase/sdk';
import { cookies } from 'next/headers';
import { buildbaseEnvironment } from '@/env';

import { SESSION_COOKIE_NAME } from '@/lib/security/private-routes';

// One name for the session cookie, shared with the proxy's sign-in check.
export { SESSION_COOKIE_NAME };

export const {
  auth,
  workspace,
  subscription,
  users,
  plans,
  usage,
  invoices,
  features,
  settings,
  notification,
  credits,
  withSession,
  client,
} = BuildBase({
  serverUrl: process.env.NEXT_PUBLIC_BUILDBASE_SERVER_URL!,
  orgId: process.env.NEXT_PUBLIC_BUILDBASE_ORG_ID!,
  environment: buildbaseEnvironment,
  getSessionId: async () => {
    const c = await cookies();
    return c.get(SESSION_COOKIE_NAME)?.value ?? null;
  },
});
