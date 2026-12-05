export type TurnstileOptions = {
  sitekey: string;
  theme: 'auto' | 'light' | 'dark';
  size: 'normal' | 'compact';
  action?: string;
  cData?: string;
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
  'timeout-callback': () => void;
  'unsupported-callback': () => void;
  'before-interactive-callback': () => void;
  'after-interactive-callback': () => void;
  'response-field': false;
  retry: 'auto' | 'never';
  'refresh-expired': 'auto' | 'never';
};

export type TurnstileAPI = {
  render: (container: HTMLElement, options: TurnstileOptions) => string | number;
  remove: (id: string | number) => void;
};

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
let pending: Promise<TurnstileAPI> | undefined;

function readyAPI(): TurnstileAPI | undefined {
  const api = (window as unknown as { turnstile?: TurnstileAPI }).turnstile;
  return typeof api?.render === 'function' && typeof api.remove === 'function' ? api : undefined;
}

/** Shared across widgets. A failed attempt is retryable; a ready API is never removed. */
export function loadTurnstile(): Promise<TurnstileAPI> {
  const api = readyAPI();
  if (api) return Promise.resolve(api);
  if (pending) return pending;

  pending = new Promise<TurnstileAPI>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src^="${SCRIPT_URL}"]`);
    const script = existing ?? document.createElement('script');
    let settled = false;
    const cleanup = () => {
      clearTimeout(timeout);
      script.removeEventListener('load', loaded);
      script.removeEventListener('error', failed);
    };
    const failed = () => {
      if (settled) return;
      settled = true;
      cleanup();
      // All callers share this attempt. Leave a working API alone if it appeared meanwhile.
      if (!readyAPI()) script.remove();
      reject(new Error('Verification could not load. Please retry.'));
    };
    const loaded = () => {
      if (settled) return;
      const api = readyAPI();
      if (!api) { failed(); return; }
      settled = true;
      cleanup();
      resolve(api);
    };
    const timeout = setTimeout(failed, 30_000);
    script.addEventListener('load', loaded);
    script.addEventListener('error', failed);
    if (!existing) {
      script.src = `${SCRIPT_URL}?render=explicit`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }).then((api) => {
    pending = undefined;
    return api;
  }, (error: unknown) => {
    pending = undefined;
    throw error;
  });
  return pending;
}
