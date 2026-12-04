'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { loadTurnstile, type TurnstileAPI } from './loadTurnstile';
import { VERIFICATION_FAILURE_MESSAGE } from '@/lib/lead-capture/verification';

export type TurnstileState = 'loading' | 'verifying' | 'interactive' | 'ready' | 'expired' | 'error';

type TurnstileProps = {
  siteKey?: string;
  theme?: 'auto' | 'light' | 'dark';
  size?: 'normal' | 'compact';
  action?: string;
  cdata?: string;
  hiddenInputName?: string;
  className?: string;
  autoRetryOnError?: boolean;
  autoRefreshOnExpire?: boolean;
  onTokenChange?: (token: string) => void;
  onStateChange?: (state: TurnstileState) => void;
  /** A parent that already waits for interaction can activate the widget directly. */
  active?: boolean;
};

const PUBLIC_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '').trim();

export default function Turnstile({
  siteKey = PUBLIC_SITE_KEY,
  theme = 'auto',
  size = 'normal',
  action,
  cdata,
  hiddenInputName = 'cfToken',
  className,
  autoRetryOnError = true,
  autoRefreshOnExpire = true,
  onTokenChange,
  onStateChange,
  active: controlledActive,
}: TurnstileProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [interacted, setInteracted] = useState(false);
  const active = controlledActive ?? interacted;
  const [token, setToken] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Parent callback changes must not recreate a live challenge on every keystroke.
  const notifyToken = useEffectEvent((value: string) => {
    setToken(value);
    onTokenChange?.(value);
  });
  const notifyState = useEffectEvent((state: TurnstileState) => onStateChange?.(state));

  useEffect(() => {
    if (controlledActive !== undefined) return;
    const form = rootRef.current?.closest('form');
    if (!form) return;
    const activate = () => setInteracted(true);
    const events = ['focusin', 'pointerdown', 'click', 'keydown', 'input', 'change', 'submit'] as const;
    events.forEach((event) => form.addEventListener(event, activate, true));
    // Focus may precede hydration or this dynamically loaded component's effect.
    if (document.activeElement && form.contains(document.activeElement)) activate();
    return () => events.forEach((event) => form.removeEventListener(event, activate, true));
  }, [controlledActive]);

  useEffect(() => {
    if (!active) return;
    let disposed = false;
    let api: TurnstileAPI | undefined;
    let widgetId: string | number | undefined;
    let hasToken = false;
    const report = (state: TurnstileState, value = '') => {
      if (disposed) return;
      hasToken = Boolean(value);
      setLoadFailed(state === 'error');
      notifyState(state);
      notifyToken(value);
    };
    const fail = () => {
      if (disposed) return;
      setLoadFailed(true);
      report('error');
    };
    report('loading');
    const ready = siteKey ? loadTurnstile() : Promise.reject(new Error('Missing verification configuration'));
    void ready.then((ready) => {
      if (disposed || !containerRef.current) return;
      setLoadFailed(false);
      api = ready;
      report('verifying');
      widgetId = api.render(containerRef.current, {
        sitekey: siteKey, theme, size, action, cData: cdata,
        // The wrapper owns the existing cfToken field, with no duplicate hidden field.
        'response-field': false,
        retry: autoRetryOnError ? 'auto' : 'never',
        'refresh-expired': autoRefreshOnExpire ? 'auto' : 'never',
        callback: (value) => report('ready', value),
        'expired-callback': () => report('expired'),
        'error-callback': () => report('error'),
        'timeout-callback': () => report('expired'),
        'unsupported-callback': () => report('error'),
        'before-interactive-callback': () => report('interactive'),
        'after-interactive-callback': () => { if (!hasToken) report('verifying'); },
      });
    }).catch(fail);
    return () => {
      disposed = true;
      notifyToken('');
      if (api && widgetId !== undefined) {
        try { api.remove(widgetId); } catch { /* Already removed during navigation. */ }
      }
    };
  }, [active, siteKey, theme, size, action, cdata, autoRetryOnError, autoRefreshOnExpire, attempt]);

  return (
    <div ref={rootRef} className={active ? className : undefined}>
      <input type="hidden" name={hiddenInputName} value={token} readOnly />
      <div ref={containerRef} />
      {loadFailed && !onStateChange ? (
        <p role="alert">
          {VERIFICATION_FAILURE_MESSAGE}{' '}
          <button type="button" className="underline" onClick={() => setAttempt((value) => value + 1)}>
            Retry verification
          </button>
        </p>
      ) : null}
    </div>
  );
}
