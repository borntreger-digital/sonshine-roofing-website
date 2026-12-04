'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { TurnstileState } from '../Turnstile';

type PendingSubmission = (token: string) => void;

/** Holds only one explicit Submit intent. Verification by itself never sends a lead. */
export function useLeadVerification() {
  const [active, setActive] = useState(false);
  const [state, setState] = useState<TurnstileState>('loading');
  const [waiting, setWaiting] = useState(false);
  const [slow, setSlow] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [generation, setGeneration] = useState(0);
  const tokenRef = useRef({ value: '', expiresAt: 0 });
  const pendingRef = useRef<PendingSubmission | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const mounted = useRef(false);

  const clearWait = useCallback(() => {
    pendingRef.current = null;
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; clearWait(); };
  }, [clearWait]);

  const activate = useCallback(() => setActive(true), []);
  const cancel = useCallback(() => {
    clearWait();
    setWaiting(false);
    setSlow(false);
  }, [clearWait]);

  const reset = useCallback(() => {
    cancel();
    tokenRef.current = { value: '', expiresAt: 0 };
    setTimedOut(false);
    setState('loading');
    setGeneration((value) => value + 1);
    setActive(true);
  }, [cancel]);

  const onStateChange = useCallback((next: TurnstileState) => {
    if (!mounted.current) return;
    setState(next);
    if (next !== 'ready') tokenRef.current = { value: '', expiresAt: 0 };
    if (next === 'error') cancel();
  }, [cancel]);

  const onTokenChange = useCallback((value: string) => {
    if (!mounted.current) return;
    tokenRef.current = { value, expiresAt: value ? Date.now() + 300_000 : 0 };
    // A late success updates verification feedback without restoring a canceled Submit.
    if (value) setTimedOut(false);
    if (!value || !pendingRef.current) return;
    const submit = pendingRef.current;
    cancel();
    tokenRef.current = { value: '', expiresAt: 0 };
    submit(value);
  }, [cancel]);

  const runWhenVerified = useCallback((submit: PendingSubmission) => {
    activate();
    if (pendingRef.current) return;
    const token = tokenRef.current;
    if (token.value && Date.now() < token.expiresAt) {
      tokenRef.current = { value: '', expiresAt: 0 };
      submit(token.value);
      return;
    }
    // A stale token or previous failure needs a fresh instance, not a repeated POST.
    if (token.value || state === 'error' || timedOut) reset();
    pendingRef.current = submit;
    setWaiting(true);
    setSlow(false);
    setTimedOut(false);
    timers.current = [
      setTimeout(() => setSlow(true), 10_000),
      setTimeout(() => {
        cancel();
        setTimedOut(true);
      }, 60_000),
    ];
  }, [activate, state, timedOut, reset, cancel]);

  return { active, state, waiting, slow, timedOut, generation, activate, cancel, reset, onStateChange, onTokenChange, runWhenVerified };
}
