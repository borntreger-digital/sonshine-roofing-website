import { deleteCookie, readCookie, writeCookie } from '@/lib/telemetry/client-cookies';
import { pushToDataLayer } from '@/lib/telemetry/gtm';
import { trackMetaPixel, type MetaStandardEvent } from '@/lib/telemetry/meta';
import { normalizePhoneForSubmit, isUsPhoneComplete, stripToPhoneDigits } from '@/lib/lead-capture/phone';
import { getLeadAttributionForSubmit } from '@/lib/lead-capture/attribution';
import { generateSriLeadId } from '@/lib/lead-capture/lead-id';
import { VERIFICATION_FAILURE_MESSAGE } from '@/lib/lead-capture/verification';

export {
  stripToPhoneDigits as sanitizePhoneInput,
  normalizePhoneForSubmit,
  formatPhoneExample,
  isUsPhoneComplete,
} from '@/lib/lead-capture/phone';

export const CONTACT_READY_COOKIE = 'ss_lead_contact_ready';
export const CONTACT_READY_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export const LEAD_SUCCESS_COOKIE = 'ss_lead_form_success';
export const LEAD_SUCCESS_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type LeadSuccessCookiePayload = {
  projectType: string;
  helpTopics?: string[];
  helpTopicLabels?: string[];
  roofAge?: string;
  roofAgeLabel?: string;
  notes?: string;
  roofTypeLabel?: string;
  timestamp?: string;
};

export interface SuccessMeta {
  projectType: string;
  helpTopicLabels: string[];
  roofAgeLabel: string | null;
  notes: string | null;
  roofTypeLabel: string | null;
}

export type ContactLeadResourceLink = {
  label: string;
  description?: string;
  href: string;
  external?: boolean;
};

const STATE_REGEX = /^[A-Za-z]{2}$/;
const ZIP_REGEX = /^\d{5}$/;

export const PREFERRED_CONTACT_VALUES = ['phone-call', 'email'] as const;
export type PreferredContactValue = (typeof PREFERRED_CONTACT_VALUES)[number];

export const DEFAULT_PREFERRED_CONTACT: PreferredContactValue = 'phone-call';

export function normalizePreferredContact(value?: string | null): PreferredContactValue {
  return value === 'email' ? 'email' : DEFAULT_PREFERRED_CONTACT;
}

export function normalizeState(value: string): string {
  return value.trim().slice(0, 2).toUpperCase();
}

export function isValidState(value: string): boolean {
  return STATE_REGEX.test(normalizeState(value));
}

export function normalizeZip(value: string): string {
  return value.replace(/\D/g, '').slice(0, 5);
}

export function isValidZip(value: string): boolean {
  return ZIP_REGEX.test(normalizeZip(value));
}

export function validateEmail(email: string): boolean {
  if (!email) return false;
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email.trim().toLowerCase());
}

export type SmsConsentChoice = 'yes' | 'no';
export type SmsConsentFieldValue = SmsConsentChoice | '';

export type SmsConsentDraft = {
  smsProjectConsent: SmsConsentFieldValue;
  smsMarketingConsent: SmsConsentFieldValue;
};

export function validateSmsConsentDraft(draft: SmsConsentDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (draft.smsProjectConsent !== 'yes' && draft.smsProjectConsent !== 'no') {
    errors.smsProjectConsent = 'Please choose Yes or No.';
  }
  if (draft.smsMarketingConsent !== 'yes' && draft.smsMarketingConsent !== 'no') {
    errors.smsMarketingConsent = 'Please choose Yes or No.';
  }
  return errors;
}

export function normalizeSmsConsentFieldValue(value: string | null | undefined): SmsConsentFieldValue {
  return value === 'yes' || value === 'no' ? value : '';
}

export function normalizeSmsConsent(value: SmsConsentFieldValue): SmsConsentChoice {
  return value === 'yes' ? 'yes' : 'no';
}

export type N8nLeadFormType = 'contact-lead' | 'financing-calculator' | 'special-offer' | 'feedback' | 'referral';
export type N8nLeadSource = 'google_ads' | 'seo';
export const CONTACT_LEAD_NOT_PROVIDED = 'Not provided';
export const CONTACT_LEAD_NOT_PROVIDED_EMAIL = 'notprovided@example.com';

export type N8nLeadPayloadV2 = {
  version: 'v2';
  sri_lead_id: string;
  lead_source: N8nLeadSource;
  formType: N8nLeadFormType;
  submittedAt: string;
  source: {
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
    ua?: string;
    tz?: string;
  };
  contact: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  address?: {
    address1?: string;
    address2?: string;
    city?: string;
    state?: string;
    zip?: string;
  };
  smsConsent: {
    projectSms: SmsConsentChoice;
    marketingSms: SmsConsentChoice;
    disclosureVersion: 'sms-consent-v1';
  };
  details: Record<string, unknown>;
  antiSpam: {
    cfToken: string;
    hp_field?: string;
  };
};

type BuildN8nLeadPayloadInput = {
  sri_lead_id?: string;
  formType: N8nLeadFormType;
  submittedAt?: string;
  source: {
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
    ua?: string;
    tz?: string;
  };
  contact: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  address?: {
    address1?: string;
    address2?: string;
    city?: string;
    state?: string;
    zip?: string;
  };
  smsConsent: SmsConsentDraft;
  details?: Record<string, unknown>;
  antiSpam: {
    cfToken: string;
    hp_field?: string;
  };
};

export type ContactLeadFormVariant = 'heroEmbedded';

type BuildContactLeadForwardPayloadInput = {
  sri_lead_id?: string;
  submittedAt?: string;
  source: BuildN8nLeadPayloadInput['source'];
  contact: BuildN8nLeadPayloadInput['contact'];
  address?: BuildN8nLeadPayloadInput['address'];
  smsConsent: SmsConsentDraft;
  details?: Record<string, unknown>;
  antiSpam: BuildN8nLeadPayloadInput['antiSpam'];
  intent?: string;
  preferredContact?: PreferredContactValue;
  placeholder?: string;
  formVariant?: ContactLeadFormVariant;
};

type BuildContactLeadSuccessPayloadInput = {
  projectType?: string;
  helpTopics?: string[];
  helpTopicLabels?: string[];
  roofAge?: string;
  roofAgeLabel?: string | null;
  notes?: string;
  roofTypeLabel?: string | null;
  timestamp?: string;
};

export type ContactLeadRoutingPlaceholderOptions = {
  intent: string;
  preferredContact?: PreferredContactValue;
  placeholder?: string;
};

export type ContactLeadRoutingPlaceholders = {
  contact: {
    email: string;
  };
  address: Required<Omit<NonNullable<BuildN8nLeadPayloadInput['address']>, 'address2'>> &
    Pick<NonNullable<BuildN8nLeadPayloadInput['address']>, 'address2'>;
  details: {
    intent: string;
    projectType: string;
    helpTopics: string[];
    helpSummary: string;
    roofAge: string;
    roofAgeLabel: string;
    roofType: string;
    notes: string;
    roofTypeLabel: string;
    preferredContact: PreferredContactValue;
    bestTime: string;
    bestTimeLabel: string;
  };
};

export function buildContactLeadRoutingPlaceholders(
  options: ContactLeadRoutingPlaceholderOptions,
): ContactLeadRoutingPlaceholders {
  const placeholder = options.placeholder?.trim() || CONTACT_LEAD_NOT_PROVIDED;

  return {
    contact: {
      email: CONTACT_LEAD_NOT_PROVIDED_EMAIL,
    },
    address: {
      address1: placeholder,
      city: placeholder,
      state: placeholder,
      zip: placeholder,
    },
    details: {
      intent: options.intent,
      projectType: placeholder,
      helpTopics: [placeholder],
      helpSummary: placeholder,
      roofAge: placeholder,
      roofAgeLabel: placeholder,
      roofType: placeholder,
      notes: placeholder,
      roofTypeLabel: placeholder,
      preferredContact: normalizePreferredContact(options.preferredContact),
      bestTime: placeholder,
      bestTimeLabel: placeholder,
    },
  };
}

function cleanString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

function compactRecord(record: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(record)) {
    if (value === undefined || value === null) continue;

    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) continue;
      next[key] = trimmed;
      continue;
    }

    if (Array.isArray(value)) {
      if (!value.length) continue;
      next[key] = value;
      continue;
    }

    if (typeof value === 'object') {
      const compacted = compactRecord(value as Record<string, unknown>);
      if (!Object.keys(compacted).length) continue;
      next[key] = compacted;
      continue;
    }

    next[key] = value;
  }

  return next;
}

export function buildN8nLeadPayload(input: BuildN8nLeadPayloadInput): N8nLeadPayloadV2 {
  const normalizedPhone = normalizePhoneForSubmit(input.contact.phone || '');
  const attribution = getLeadAttributionForSubmit();

  const source = compactRecord({
    page: input.source.page,
    gclid: attribution?.gclid || input.source.gclid,
    gbraid: attribution?.gbraid || input.source.gbraid,
    wbraid: attribution?.wbraid || input.source.wbraid,
    utm_source: attribution?.utm_source || input.source.utm_source,
    utm_medium: attribution?.utm_medium || input.source.utm_medium,
    utm_campaign: attribution?.utm_campaign || input.source.utm_campaign,
    utm_term: attribution?.utm_term || input.source.utm_term,
    utm_content: attribution?.utm_content || input.source.utm_content,
    landing_page: attribution?.landing_page || input.source.landing_page,
    referrer: attribution?.referrer || input.source.referrer,
    ua: input.source.ua,
    tz: input.source.tz,
  }) as N8nLeadPayloadV2['source'];

  const contact: N8nLeadPayloadV2['contact'] = {
    firstName: cleanString(input.contact.firstName) || '',
    lastName: cleanString(input.contact.lastName) || '',
    email: cleanString(input.contact.email) || '',
    phone: normalizedPhone,
  };

  const payload: N8nLeadPayloadV2 = {
    version: 'v2',
    sri_lead_id: cleanString(input.sri_lead_id) || generateSriLeadId(),
    lead_source: source.gclid || source.gbraid || source.wbraid ? 'google_ads' : 'seo',
    formType: input.formType,
    submittedAt: cleanString(input.submittedAt) || new Date().toISOString(),
    source,
    contact,
    smsConsent: {
      projectSms: normalizeSmsConsent(input.smsConsent.smsProjectConsent),
      marketingSms: normalizeSmsConsent(input.smsConsent.smsMarketingConsent),
      disclosureVersion: 'sms-consent-v1',
    },
    details: compactRecord(input.details || {}),
    antiSpam: compactRecord({
      cfToken: input.antiSpam.cfToken,
      hp_field: input.antiSpam.hp_field,
    }) as N8nLeadPayloadV2['antiSpam'],
  };

  const address = compactRecord({
    address1: input.address?.address1,
    address2: input.address?.address2,
    city: input.address?.city,
    state: input.address?.state,
    zip: input.address?.zip,
  });
  if (Object.keys(address).length) {
    payload.address = address as N8nLeadPayloadV2['address'];
  }

  return payload;
}

export function buildContactLeadForwardPayload(input: BuildContactLeadForwardPayloadInput): N8nLeadPayloadV2 {
  const routingPlaceholders = buildContactLeadRoutingPlaceholders({
    intent: input.intent || 'free-estimate',
    preferredContact: input.preferredContact,
    placeholder: input.placeholder,
  });
  const details = compactRecord(input.details || {});

  return buildN8nLeadPayload({
    sri_lead_id: input.sri_lead_id,
    formType: 'contact-lead',
    submittedAt: input.submittedAt,
    source: input.source,
    contact: {
      firstName: input.contact.firstName,
      lastName: input.contact.lastName,
      email: input.contact.email,
      phone: input.contact.phone,
    },
    address: {
      address1: cleanString(input.address?.address1) || routingPlaceholders.address.address1,
      address2: cleanString(input.address?.address2) || routingPlaceholders.address.address2,
      city: cleanString(input.address?.city) || routingPlaceholders.address.city,
      state: cleanString(input.address?.state) || routingPlaceholders.address.state,
      zip: cleanString(input.address?.zip) || routingPlaceholders.address.zip,
    },
    smsConsent: input.smsConsent,
    details: {
      ...routingPlaceholders.details,
      ...details,
      ...(input.formVariant ? { formVariant: input.formVariant } : {}),
    },
    antiSpam: input.antiSpam,
  });
}

export type ContactIdentityDraft = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

export type ContactAddressDraft = {
  address1: string;
  address2?: string;
  city: string;
  state: string;
  zip: string;
};

export function validateContactIdentityDraft(
  draft: ContactIdentityDraft,
  options: { phoneRequired?: boolean; emailRequired?: boolean; requireAtLeastOneContactMethod?: boolean } = {},
): Record<string, string> {
  const {
    phoneRequired = true,
    emailRequired = true,
    requireAtLeastOneContactMethod = false,
  } = options;
  const errors: Record<string, string> = {};
  const emailValue = draft.email.trim();
  if (!draft.firstName.trim()) errors.firstName = 'Enter your first name.';
  if (!draft.lastName.trim()) errors.lastName = 'Enter your last name.';
  const phoneDigits = stripToPhoneDigits(draft.phone || '');
  const hasPhoneInput = phoneDigits.length > 0;
  const hasEmailInput = emailValue.length > 0;

  if (emailRequired) {
    if (!validateEmail(emailValue)) {
      errors.email = 'Enter a valid email (example@gmail.com).';
    }
  } else if (hasEmailInput && !validateEmail(emailValue)) {
    errors.email = 'Enter a valid email (example@gmail.com).';
  }

  if ((phoneRequired || hasPhoneInput) && !isUsPhoneComplete(phoneDigits)) {
    errors.phone = 'Enter a valid 10-digit phone number';
  }
  if (requireAtLeastOneContactMethod && !hasEmailInput && !hasPhoneInput) {
    errors.email = 'Enter an email or phone number.';
    errors.phone = 'Enter a phone number or email address.';
  }
  return errors;
}

export function validateContactAddressDraft(draft: ContactAddressDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  const stateValueRaw = draft.state ?? '';
  const zipValueRaw = draft.zip ?? '';
  const stateValue = normalizeState(stateValueRaw);
  const zipValue = normalizeZip(zipValueRaw);

  if (!draft.address1 || !draft.address1.trim()) errors.address1 = 'Enter your street address.';
  if (!draft.city || !draft.city.trim()) errors.city = 'Enter your city.';
  if (!stateValueRaw.trim()) {
    errors.state = 'State is required.';
  } else if (!isValidState(stateValue)) {
    errors.state = 'Use the two-letter state code.';
  }
  if (!zipValueRaw.trim()) {
    errors.zip = 'ZIP is required.';
  } else if (!isValidZip(zipValue)) {
    errors.zip = 'ZIP should be 5 digits.';
  }
  return errors;
}

export function buildContactLeadSuccessPayload(input: BuildContactLeadSuccessPayloadInput): LeadSuccessCookiePayload {
  const payload: LeadSuccessCookiePayload = {
    projectType: cleanString(input.projectType) || 'contact',
    timestamp: cleanString(input.timestamp) || new Date().toISOString(),
  };

  if (input.helpTopics) {
    payload.helpTopics = input.helpTopics.filter((value): value is string => typeof value === 'string');
  }
  if (input.helpTopicLabels) {
    payload.helpTopicLabels = input.helpTopicLabels.filter((value): value is string => typeof value === 'string');
  }

  const roofAge = cleanString(input.roofAge);
  if (roofAge) payload.roofAge = roofAge;
  const roofAgeLabel = cleanString(input.roofAgeLabel);
  if (roofAgeLabel) payload.roofAgeLabel = roofAgeLabel;
  const notes = cleanString(input.notes);
  if (notes) payload.notes = notes;
  const roofTypeLabel = cleanString(input.roofTypeLabel);
  if (roofTypeLabel) payload.roofTypeLabel = roofTypeLabel;

  return payload;
}

export function persistLeadSuccessCookie(payload: LeadSuccessCookiePayload) {
  try {
    writeCookie(LEAD_SUCCESS_COOKIE, JSON.stringify(payload), LEAD_SUCCESS_MAX_AGE);
  } catch {
    // ignore write errors
  }
}

export function parseLeadSuccessCookie(rawCookie?: string | null): LeadSuccessCookiePayload | null {
  const source = rawCookie ?? (typeof document !== 'undefined' ? readCookie(LEAD_SUCCESS_COOKIE) : null);
  if (!source) return null;

  try {
    const decoded = decodeURIComponent(source);
    const parsed = JSON.parse(decoded) as LeadSuccessCookiePayload;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.projectType !== 'string' || !parsed.projectType.trim()) return null;

    const payload: LeadSuccessCookiePayload = {
      projectType: parsed.projectType,
    };

    if (Array.isArray(parsed.helpTopics)) {
      payload.helpTopics = parsed.helpTopics.filter((value): value is string => typeof value === 'string');
    }

    if (Array.isArray(parsed.helpTopicLabels)) {
      payload.helpTopicLabels = parsed.helpTopicLabels.filter((value): value is string => typeof value === 'string');
    }

    if (typeof parsed.roofAge === 'string') {
      payload.roofAge = parsed.roofAge;
    }

    if (typeof parsed.roofAgeLabel === 'string') {
      payload.roofAgeLabel = parsed.roofAgeLabel;
    }

    if (typeof parsed.notes === 'string') {
      payload.notes = parsed.notes;
    }

    if (typeof parsed.roofTypeLabel === 'string') {
      payload.roofTypeLabel = parsed.roofTypeLabel;
    }

    if (typeof parsed.timestamp === 'string') {
      payload.timestamp = parsed.timestamp;
    }

    return payload;
  } catch {
    if (typeof document !== 'undefined') {
      deleteCookie(LEAD_SUCCESS_COOKIE);
    }
    return null;
  }
}

export type LeadApiResponse = {
  ok?: boolean;
  code?: string;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

export type SubmitLeadResult =
  | { ok: true; status: number; data: LeadApiResponse }
  | { ok: false; status?: number; error: string; fieldErrors?: Record<string, string[]> };

export type SubmitLeadOptions = {
  endpoint?: string;
  signal?: AbortSignal;
  contactReadyCookie?: boolean;
  contactReadyCookieMaxAge?: number;
  gtmEvent?: Record<string, unknown>;
  metaPixelEvents?: MetaStandardEvent | MetaStandardEvent[];
};

const DEFAULT_ENDPOINT = '/api/lead';
const LEAD_API_FIELD_ERROR_KEY_MAP: Record<string, string> = {
  'contact.firstName': 'firstName',
  'contact.lastName': 'lastName',
  'contact.email': 'email',
  'contact.phone': 'phone',
  'details.referredHomeowner.phone': 'homeownerPhone',
  'address.address1': 'address1',
  'address.address2': 'address2',
  'address.city': 'city',
  'address.state': 'state',
  'address.zip': 'zip',
  'smsConsent.projectSms': 'smsProjectConsent',
  'smsConsent.marketingSms': 'smsMarketingConsent',
  'antiSpam.cfToken': 'cfToken',
  'details.message': 'message',
};

export function mapLeadApiFieldErrors(fieldErrors?: Record<string, string[]>): Record<string, string> {
  if (!fieldErrors) return {};

  return Object.entries(fieldErrors).reduce<Record<string, string>>((acc, [key, messages]) => {
    if (!Array.isArray(messages) || !messages.length) {
      return acc;
    }

    const mappedKey = LEAD_API_FIELD_ERROR_KEY_MAP[key] || key;
    if (!(mappedKey in acc)) {
      acc[mappedKey] = mappedKey === 'cfToken' ? VERIFICATION_FAILURE_MESSAGE : String(messages[0]);
    }
    return acc;
  }, {});
}

function fireMetaPixelEvents(events?: MetaStandardEvent | MetaStandardEvent[]) {
  if (!events) return;
  const list = Array.isArray(events) ? events : [events];

  for (const event of list) {
    trackMetaPixel(event);
  }
}

export async function submitLead<T extends Record<string, unknown>>(
  payload: T,
  options: SubmitLeadOptions = {},
): Promise<SubmitLeadResult> {
  const {
    endpoint = DEFAULT_ENDPOINT,
    signal,
    contactReadyCookie = true,
    contactReadyCookieMaxAge = CONTACT_READY_MAX_AGE,
    gtmEvent,
    metaPixelEvents,
  } = options;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });

    let json: LeadApiResponse | null = null;
    try {
      json = (await response.json()) as LeadApiResponse;
    } catch {
      json = null;
    }

    const upstreamExplicitFailure = json?.ok === false;
    if (response.ok && !upstreamExplicitFailure) {
      if (contactReadyCookie) {
        writeCookie(CONTACT_READY_COOKIE, '1', contactReadyCookieMaxAge);
      }
      if (gtmEvent) pushToDataLayer(gtmEvent);
      fireMetaPixelEvents(metaPixelEvents);
      return { ok: true, status: response.status, data: json || {} };
    }

    const errorMessage =
      json?.error ||
      response.statusText ||
      `Unable to submit lead (${response.status})`;
    return {
      ok: false,
      status: response.status,
      error: json?.code === 'verification_failed' || /\bturnstile\b/i.test(errorMessage) || json?.fieldErrors?.['antiSpam.cfToken']
        ? VERIFICATION_FAILURE_MESSAGE
        : errorMessage,
      fieldErrors: json?.fieldErrors,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : null;
    return {
      ok: false,
      error: message || 'Network error',
    };
  }
}
