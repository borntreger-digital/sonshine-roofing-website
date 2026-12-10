import type { N8nLeadPayloadV2, N8nLeadFormType } from '@/lib/lead-capture/contact-lead';
import { readCookie, writeCookie } from '@/lib/telemetry/client-cookies';
import { pushToDataLayer } from '@/lib/telemetry/gtm';
import { CLICK_ID_FIELDS } from '@/lib/lead-capture/attribution';
import { LEAD_CONVERSION_VALUES } from './conversion-values';
import { getLegacyLeadType, normalizeProjectType, type ProjectType } from './project-type';
import { normalizeSpecialOfferConversionValue } from './special-offer-conversion';

export const THANK_YOU_CONTEXT_KEY = 'ss_lead_thank_you_context_v1';
export const THANK_YOU_CONVERTED_KEY = 'ss_lead_converted_ids_v1';
export const THANK_YOU_CONTEXT_MAX_AGE = 60 * 60 * 24 * 90; // 90 days

const NOT_PROVIDED_VALUES = new Set(['not provided', 'notprovided@example.com']);
const ADS_LEAD_ELIGIBLE_FORM_TYPES = new Set<N8nLeadFormType>([
  'contact-lead',
  'referral',
  'special-offer',
]);

export type LeadType = 'roof_replacement' | 'roof_repair' | 'other' | 'special_offer';

export type ThankYouSource = {
  page: string;
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  landing_page?: string;
  referrer?: string;
};

export type ThankYouLeadContext = {
  sri_lead_id: string;
  formType: N8nLeadFormType;
  source: ThankYouSource;
  address?: {
    city?: string;
    zip?: string;
  };
  details?: {
    projectType?: string;
  };
  offer?: {
    slug: string;
    code?: string;
    conversionValue: number;
  };
  submittedAt: string;
};

export type AdsLeadDataLayerEvent = {
  event: 'ads_lead_submit';
  city: string | null;
  zip: string | null;
  form_location: string;
  conversion_value: number;
  currency: 'USD';
  lead_id: string;
  lead_type: LeadType;
  projectType: ProjectType | null;
  offer_slug?: string;
  offer_code?: string | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const cleanValue = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (NOT_PROVIDED_VALUES.has(trimmed.toLowerCase())) return undefined;
  return trimmed;
};

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function parseJsonRecord(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw));
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function readJsonRecord(key: string): Record<string, unknown> | null {
  const local = getStorage();
  const localRecord = local ? parseJsonRecord(local.getItem(key)) : null;
  if (localRecord) return localRecord;
  return parseJsonRecord(readCookie(key));
}

function writeJson(key: string, value: unknown, maxAge = THANK_YOU_CONTEXT_MAX_AGE) {
  const serialized = JSON.stringify(value);
  const local = getStorage();
  try {
    local?.setItem(key, serialized);
  } catch {
    // ignore storage write failures
  }
  writeCookie(key, serialized, maxAge);
}

function extractDetails(details: Record<string, unknown>): ThankYouLeadContext['details'] {
  const projectType = normalizeProjectType(details.projectType) ?? cleanValue(details.projectType);
  return projectType ? { projectType } : undefined;
}

function extractOffer(value: unknown): ThankYouLeadContext['offer'] {
  if (!isRecord(value)) return undefined;
  const slug = cleanValue(value.slug);
  const conversionValue = normalizeSpecialOfferConversionValue(value.conversionValue);
  if (!slug || conversionValue === null) return undefined;
  const code = cleanValue(value.code);
  return { slug, ...(code ? { code } : {}), conversionValue };
}

export function buildThankYouContext(
  payload: N8nLeadPayloadV2,
  specialOfferConversionValue?: number,
): ThankYouLeadContext {
  const source: ThankYouSource = {
    page: cleanValue(payload.source.page) || '/',
    ...(cleanValue(payload.source.gclid) ? { gclid: cleanValue(payload.source.gclid) } : {}),
    ...(cleanValue(payload.source.gbraid) ? { gbraid: cleanValue(payload.source.gbraid) } : {}),
    ...(cleanValue(payload.source.wbraid) ? { wbraid: cleanValue(payload.source.wbraid) } : {}),
    ...(cleanValue(payload.source.utm_source) ? { utm_source: cleanValue(payload.source.utm_source) } : {}),
    ...(cleanValue(payload.source.utm_medium) ? { utm_medium: cleanValue(payload.source.utm_medium) } : {}),
    ...(cleanValue(payload.source.utm_campaign) ? { utm_campaign: cleanValue(payload.source.utm_campaign) } : {}),
    ...(cleanValue(payload.source.utm_term) ? { utm_term: cleanValue(payload.source.utm_term) } : {}),
    ...(cleanValue(payload.source.utm_content) ? { utm_content: cleanValue(payload.source.utm_content) } : {}),
    ...(cleanValue(payload.source.landing_page) ? { landing_page: cleanValue(payload.source.landing_page) } : {}),
    ...(cleanValue(payload.source.referrer) ? { referrer: cleanValue(payload.source.referrer) } : {}),
  };

  const city = cleanValue(payload.address?.city);
  const zip = cleanValue(payload.address?.zip);
  const offer = payload.formType === 'special-offer'
    ? extractOffer({
        slug: payload.details?.offerSlug,
        code: payload.details?.offerCode,
        conversionValue: specialOfferConversionValue,
      })
    : undefined;

  return {
    sri_lead_id: payload.sri_lead_id,
    formType: payload.formType,
    submittedAt: payload.submittedAt,
    source,
    ...(city || zip ? { address: { ...(city ? { city } : {}), ...(zip ? { zip } : {}) } } : {}),
    ...(payload.details ? { details: extractDetails(payload.details) } : {}),
    ...(offer ? { offer } : {}),
  };
}

export function persistThankYouContext(payload: N8nLeadPayloadV2, specialOfferConversionValue?: number) {
  const context = buildThankYouContext(payload, specialOfferConversionValue);
  const record = readJsonRecord(THANK_YOU_CONTEXT_KEY) ?? {};
  record[context.sri_lead_id] = context;
  writeJson(THANK_YOU_CONTEXT_KEY, record);
}

function parseThankYouLeadContext(value: unknown): ThankYouLeadContext | null {
  if (!isRecord(value)) return null;
  const sriLeadId = cleanValue(value.sri_lead_id);
  const formType = cleanValue(value.formType) as N8nLeadFormType | undefined;
  const submittedAt = cleanValue(value.submittedAt);
  const sourceRaw = isRecord(value.source) ? value.source : null;
  const page = sourceRaw ? cleanValue(sourceRaw.page) : undefined;
  if (!sriLeadId || !formType || !submittedAt || !page) return null;

  const source: ThankYouSource = { page };
  for (const field of [
    'gclid',
    'gbraid',
    'wbraid',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'landing_page',
    'referrer',
  ] as const) {
    const fieldValue = sourceRaw ? cleanValue(sourceRaw[field]) : undefined;
    if (fieldValue) source[field] = fieldValue;
  }

  const addressRaw = isRecord(value.address) ? value.address : null;
  const city = addressRaw ? cleanValue(addressRaw.city) : undefined;
  const zip = addressRaw ? cleanValue(addressRaw.zip) : undefined;

  const detailsRaw = isRecord(value.details) ? value.details : {};
  const details = extractDetails(detailsRaw);
  const offer = formType === 'special-offer' ? extractOffer(value.offer) : undefined;

  return {
    sri_lead_id: sriLeadId,
    formType,
    submittedAt,
    source,
    ...(city || zip ? { address: { ...(city ? { city } : {}), ...(zip ? { zip } : {}) } } : {}),
    ...(details ? { details } : {}),
    ...(offer ? { offer } : {}),
  };
}

export function readThankYouContext(leadId?: string | null): ThankYouLeadContext | null {
  const id = cleanValue(leadId);
  if (!id) return null;
  const record = readJsonRecord(THANK_YOU_CONTEXT_KEY);
  if (!record) return null;
  return parseThankYouLeadContext(record[id]);
}

export function buildThankYouUrl(payload: N8nLeadPayloadV2): string {
  const params = new URLSearchParams();
  params.set('sri_lead_id', payload.sri_lead_id);
  params.set('form_type', payload.formType);

  for (const field of [
    ...CLICK_ID_FIELDS,
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'landing_page',
    'referrer',
  ] as const) {
    const value = cleanValue(payload.source[field]);
    if (value) params.set(field, value);
  }

  return `/thank-you?${params.toString()}`;
}

export function redirectToThankYou(payload: N8nLeadPayloadV2, specialOfferConversionValue?: number): void {
  persistThankYouContext(payload, specialOfferConversionValue);
  if (typeof window !== 'undefined') {
    window.location.assign(buildThankYouUrl(payload));
  }
}

export function buildAdsLeadDataLayerEvent(context: ThankYouLeadContext): AdsLeadDataLayerEvent | null {
  if (!ADS_LEAD_ELIGIBLE_FORM_TYPES.has(context.formType)) return null;

  const base = {
    event: 'ads_lead_submit' as const,
    city: cleanValue(context.address?.city) ?? null,
    zip: cleanValue(context.address?.zip) ?? null,
    form_location: cleanValue(context.source.page) || '/',
    currency: 'USD' as const,
    lead_id: context.sri_lead_id,
  };

  if (context.formType === 'special-offer') {
    const offer = extractOffer(context.offer);
    if (!offer) return null;
    return {
      ...base,
      conversion_value: offer.conversionValue,
      lead_type: 'special_offer',
      // Explicitly clear an earlier project's dataLayer value for GTM's data model.
      projectType: null,
      offer_slug: offer.slug,
      offer_code: offer.code ?? null,
    };
  }

  // Older referral contexts did not store their fixed replacement project type.
  const projectType = normalizeProjectType(context.details?.projectType) ??
    (context.formType === 'referral' && !context.details?.projectType ? 'retail' : undefined);
  if (!projectType) return null;

  return {
    ...base,
    conversion_value: LEAD_CONVERSION_VALUES[projectType],
    lead_type: getLegacyLeadType(projectType),
    projectType,
  };
}

function readConvertedIds(): string[] {
  const raw = readJsonRecord(THANK_YOU_CONVERTED_KEY);
  const ids = Array.isArray(raw?.ids) ? raw.ids : [];
  return ids.filter((id): id is string => typeof id === 'string' && Boolean(cleanValue(id)));
}

function writeConvertedIds(ids: string[]) {
  writeJson(THANK_YOU_CONVERTED_KEY, { ids: ids.slice(-100) });
}

export function fireAdsLeadSubmitOnce(context: ThankYouLeadContext): AdsLeadDataLayerEvent | null {
  const event = buildAdsLeadDataLayerEvent(context);
  if (!event) return null;

  const convertedIds = readConvertedIds();
  if (convertedIds.includes(context.sri_lead_id)) return null;

  pushToDataLayer(event);
  writeConvertedIds([...convertedIds, context.sri_lead_id]);
  return event;
}
