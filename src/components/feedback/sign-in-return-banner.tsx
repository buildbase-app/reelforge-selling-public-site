'use client';

import { useSyncExternalStore } from 'react';
import {
  isSignInReturnPending,
  onSignInReturnChange,
  SIGNING_IN,
} from '@/components/auth/sign-in-return';
import { Spinner } from './spinner';

/** "Signing you in…" across the top while a sign-in return finishes. */
export default function SignInReturnBanner() {
  const pending = useSyncExternalStore(
    onSignInReturnChange,
    isSignInReturnPending,
    () => false
  );
  if (!pending) return null;
  return (
    <div
      role="status"
      data-signing-in=""
      className="bg-background fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 border-b px-4 py-3 text-sm shadow-sm"
    >
      <Spinner />
      {SIGNING_IN}
    </div>
  );
}
