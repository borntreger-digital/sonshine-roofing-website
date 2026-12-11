import type { EnhancedConversionHandoff } from '@/lib/lead-capture/enhanced-conversions';

type GtmEvent = Record<string, unknown>;
export type GtmWindow = Window & {
  dataLayer?: GtmEvent[];
  __gtmQueue?: GtmEvent[];
  __gtmLoaded?: boolean;
};

// Pending contact data is private to this module, not exposed on __gtmQueue.
const pendingData = new WeakMap<GtmEvent, EnhancedConversionHandoff>();
const expiryTimers = new WeakMap<GtmEvent, number>();

function ensureGlobals(win: GtmWindow) {
  win.dataLayer ??= [];
  win.__gtmQueue ??= [];
  win.__gtmLoaded ??= false;
}

function clearPending(win: GtmWindow, event: GtmEvent) {
  const timer = expiryTimers.get(event);
  if (timer !== undefined) win.clearTimeout(timer);
  expiryTimers.delete(event);
  pendingData.delete(event);
}

function dispatch(win: GtmWindow, event: GtmEvent) {
  if (event.event === 'ads_lead_submit') {
    const handoff = pendingData.get(event);
    const userData = handoff && handoff.expiresAt > Date.now() ? handoff.userData : undefined;
    clearPending(win, event);
    // GTM processes each message in order and evaluates tag variables for the
    // event before the next message. Reset both sides of every Ads lead event,
    // including QuickQuote and conversions with no usable enhanced data.
    win.dataLayer!.push({ ads_user_data: null });
    win.dataLayer!.push({ ...event, ads_user_data: userData ?? null });
    win.dataLayer!.push({ ads_user_data: null });
  } else {
    win.dataLayer!.push(event);
  }
}

function logDebug(message: string, event: GtmEvent) {
  if (process.env.NODE_ENV === 'production') return;
  try {
    // Never log the event payload: it may contain customer information.
    console.info(`[GTM] ${message}`, { event: event.event });
  } catch { /* Logging must not interrupt delivery. */ }
}

export function pushToDataLayer(event: GtmEvent, handoff?: EnhancedConversionHandoff) {
  if (typeof window === 'undefined') return;
  const win = window as GtmWindow;
  ensureGlobals(win);
  const message = { ...event };
  // EC input travels only through the explicit, expiring handoff argument.
  delete message.ads_user_data;
  if (message.event === 'ads_lead_submit' && handoff && handoff.expiresAt > Date.now()) {
    pendingData.set(message, handoff);
    if (!win.__gtmLoaded) {
      expiryTimers.set(message, win.setTimeout(() => clearPending(win, message), handoff.expiresAt - Date.now()));
    }
  }
  if (win.__gtmLoaded) {
    dispatch(win, message);
    logDebug('pushed', message);
  } else {
    win.__gtmQueue!.push(message);
    logDebug('queued', message);
  }
}

export function flushQueuedEvents(win: GtmWindow) {
  ensureGlobals(win);
  while (win.__gtmQueue!.length) {
    const event = win.__gtmQueue!.shift();
    if (event) dispatch(win, event);
  }
}

export function gtmHasLoaded(): boolean {
  return typeof window !== 'undefined' && Boolean((window as GtmWindow).__gtmLoaded);
}
