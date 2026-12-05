'use client';

import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { VERIFICATION_FAILURE_MESSAGE } from '@/lib/lead-capture/verification';

/** A fresh token resolves verification feedback, never unrelated form errors. */
export function useVerificationRecovery(
  setError: Dispatch<SetStateAction<string | null>>,
  setFieldErrors: Dispatch<SetStateAction<Record<string, string>>>,
) {
  return useCallback((token: string) => {
    if (!token) return;
    setError((current) => current === VERIFICATION_FAILURE_MESSAGE ? null : current);
    setFieldErrors((current) => {
      if (!Object.hasOwn(current, 'cfToken')) return current;
      const next = { ...current };
      delete next.cfToken;
      return next;
    });
  }, [setError, setFieldErrors]);
}
