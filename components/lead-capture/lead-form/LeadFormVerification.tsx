'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { useLeadVerification } from './useLeadVerification';
import styles from './LeadFormVerification.module.css';
import { VERIFICATION_FAILURE_MESSAGE } from '@/lib/lead-capture/verification';

const Turnstile = dynamic(() => import('../Turnstile'), { ssr: false });

type Props = {
  verification: ReturnType<typeof useLeadVerification>;
  tone: 'default' | 'hero';
};

export default function LeadFormVerification({ verification, tone }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<'normal' | 'compact' | null>(null);
  const { active, state, waiting, slow, timedOut, generation, onStateChange, onTokenChange, reset, cancel } = verification;

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => setSize(element.getBoundingClientRect().width < 300 ? 'compact' : 'normal');
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (waiting && state === 'interactive') {
      container.current?.focus({ preventScroll: true });
      container.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [waiting, state]);

  const failed = state === 'error' || timedOut;
  const message = failed ? VERIFICATION_FAILURE_MESSAGE
    : state === 'interactive' ? 'Please complete the verification above.'
    : waiting ? (slow ? 'Verification is taking longer than usual. Please wait.' : 'Verifying… Please wait.')
    : state === 'ready' ? 'Verification complete.'
    : state === 'expired' ? 'Verification expired. Refreshing…'
    : 'Loading verification…';

  return (
    <div ref={container} className={styles.root} tabIndex={active ? -1 : undefined} aria-label={active ? 'Security verification' : undefined}>
      {active ? <>
        <div className={styles.slot}>
          {size ? (
            <Turnstile active key={generation} size={size} action="contact-lead" onTokenChange={onTokenChange} onStateChange={onStateChange} />
          ) : null}
        </div>
        <div className={`${styles.status} ${tone === 'hero' ? 'text-slate-300' : 'text-slate-600'}`}>
          <p role="status" aria-live="polite" aria-atomic="true">{message}</p>
          {waiting ? <button type="button" className="underline" onClick={cancel}>Cancel waiting</button> : null}
          {failed ? (
            <p>
              <button type="button" className="underline" onClick={reset}>Retry verification</button>
            </p>
          ) : null}
        </div>
      </> : null}
    </div>
  );
}
