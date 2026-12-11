import type { N8nLeadPayloadV2 } from './contact-lead';

export const ENHANCED_DATA_KEY = 'ss_ads_user_data_v1';
export const ENHANCED_DATA_MAX_AGE_MS = 10 * 60 * 1000;

export type EnhancedConversionData = {
  email?: string;
  phone_number?: string;
  address?: {
    first_name?: string;
    last_name?: string;
    street?: string;
    city?: string;
    region?: string;
    postal_code?: string;
    country?: 'US';
  };
};

export type EnhancedConversionHandoff = {
  userData: EnhancedConversionData;
  expiresAt: number;
};

const ELIGIBLE_FORMS = new Set(['contact-lead', 'referral', 'special-offer']);
const PLACEHOLDERS = new Set(['not provided', 'notprovided@example.com']);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function text(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed && !PLACEHOLDERS.has(trimmed.toLowerCase()) ? trimmed : undefined;
}

function email(value: unknown): string | undefined {
  const cleaned = text(value)?.toLowerCase();
  if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) return undefined;
  const [local, domain] = cleaned.split('@');
  return `${/^(gmail|googlemail)\.com$/.test(domain) ? local.replaceAll('.', '') : local}@${domain}`;
}

function phone(value: unknown): string | undefined {
  const cleaned = text(value);
  // Native forms accept US numbers. Reject extensions, other countries and
  // malformed lengths instead of silently truncating them to a different number.
  if (!cleaned || !/^\+?[\d() .-]+$/.test(cleaned)) return undefined;
  const digits = cleaned.replace(/\D/g, '');
  if (cleaned.startsWith('+') && !(digits.length === 11 && digits.startsWith('1'))) return undefined;
  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(national) ? `+1${national}` : undefined;
}

// Also used when reading sessionStorage: only explicitly supported fields survive.
function normalizeData(value: unknown): EnhancedConversionData | undefined {
  if (!isRecord(value)) return undefined;
  const data: EnhancedConversionData = {};
  const emailValue = email(value.email);
  const phoneValue = phone(value.phone_number);
  if (emailValue) data.email = emailValue;
  if (phoneValue) data.phone_number = phoneValue;
  if (isRecord(value.address)) {
    const address: NonNullable<EnhancedConversionData['address']> = {};
    for (const key of ['first_name', 'last_name', 'street', 'city', 'region', 'postal_code'] as const) {
      const field = text(value.address[key]);
      if (field) address[key] = field;
    }
    if (address.street || address.city || address.region || address.postal_code) address.country = 'US';
    if (Object.keys(address).length) data.address = address;
  }
  return Object.keys(data).length ? data : undefined;
}

export function buildEnhancedConversionData(payload: N8nLeadPayloadV2): EnhancedConversionData | undefined {
  if (!ELIGIBLE_FORMS.has(payload.formType)) return undefined;
  // A referral contains two people. Only contact is the submitting referrer;
  // never use the referred homeowner's identity or property for matching.
  const address = payload.formType === 'contact-lead' ? payload.address : undefined;
  return normalizeData({
    email: payload.contact?.email,
    phone_number: payload.contact?.phone,
    address: {
      first_name: payload.contact?.firstName,
      last_name: payload.contact?.lastName,
      street: address?.address1,
      city: address?.city,
      region: address?.state,
      postal_code: address?.zip,
    },
  });
}

function sessionStorage(): Storage | null {
  try { return typeof window === 'undefined' ? null : window.sessionStorage; }
  catch { return null; }
}

type PendingRecord = Record<string, EnhancedConversionHandoff>;
function readPending(storage: Storage, now: number): PendingRecord {
  const valid: PendingRecord = Object.create(null);
  const raw: unknown = JSON.parse(storage.getItem(ENHANCED_DATA_KEY) || '{}');
  if (!isRecord(raw)) return valid;
  for (const [id, entry] of Object.entries(raw)) {
    if (!isRecord(entry) || typeof entry.expiresAt !== 'number' ||
      entry.expiresAt <= now || entry.expiresAt > now + ENHANCED_DATA_MAX_AGE_MS) continue;
    const userData = normalizeData(entry.userData);
    if (userData) valid[id] = { userData, expiresAt: entry.expiresAt };
  }
  return valid;
}

function writePending(storage: Storage, record: PendingRecord) {
  if (Object.keys(record).length) storage.setItem(ENHANCED_DATA_KEY, JSON.stringify(record));
  else storage.removeItem(ENHANCED_DATA_KEY);
}

let cleanupTimer: number | undefined;
function scheduleCleanup(record: PendingRecord) {
  if (typeof window === 'undefined') return;
  window.clearTimeout(cleanupTimer);
  cleanupTimer = undefined;
  const deadlines = Object.values(record).map(entry => entry.expiresAt);
  if (!deadlines.length) return;
  cleanupTimer = window.setTimeout(() => {
    const storage = sessionStorage();
    if (!storage) return;
    try {
      const remaining = readPending(storage, Date.now());
      writePending(storage, remaining);
      scheduleCleanup(remaining);
    } catch { /* Storage may be disabled while the page is open. */ }
  }, Math.max(0, Math.min(...deadlines) - Date.now()));
}

// Called only after native submission acceptance, immediately before redirect.
export function persistEnhancedConversionData(payload: N8nLeadPayloadV2) {
  const storage = sessionStorage();
  if (!storage) return;
  try {
    const now = Date.now();
    let pending: PendingRecord;
    try { pending = readPending(storage, now); }
    catch { pending = Object.create(null); }
    delete pending[payload.sri_lead_id];
    const userData = buildEnhancedConversionData(payload);
    if (userData) pending[payload.sri_lead_id] = { userData, expiresAt: now + ENHANCED_DATA_MAX_AGE_MS };
    writePending(storage, pending);
    scheduleCleanup(pending);
  } catch { /* Enhanced data is optional; storage failure must not fail a lead. */ }
}

export function takeEnhancedConversionData(leadId: string): EnhancedConversionHandoff | undefined {
  const storage = sessionStorage();
  if (!storage) return undefined;
  try {
    const pending = readPending(storage, Date.now());
    const handoff = pending[leadId];
    delete pending[leadId];
    // Consume successfully before returning; if removal fails, omit enrichment.
    writePending(storage, pending);
    scheduleCleanup(pending);
    return handoff;
  } catch {
    try { storage.removeItem(ENHANCED_DATA_KEY); } catch { /* Unavailable storage. */ }
    return undefined;
  }
}
