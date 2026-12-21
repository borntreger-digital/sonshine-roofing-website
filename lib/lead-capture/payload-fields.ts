/** Shared optional-value and detail contract for native browser/API submissions. */
export const NOT_PROVIDED = 'Not provided';

export function textOrNotProvided(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value.trim() : NOT_PROVIDED;
}

export function normalizeAddress2(value: unknown): string | null {
  const line = typeof value === 'string' ? value.trim() : '';
  // Older tabs still submit the placeholder when the unit is blank.
  return line && line !== NOT_PROVIDED ? line : null;
}

const DETAIL_FIELDS: Record<string, readonly string[]> = {
  'contact-lead': ['projectType', 'notes', 'formVariant'],
  referral: ['projectType', 'referredHomeowner', 'notes'],
  'special-offer': ['projectType', 'offerCode', 'offerSlug', 'offerTitle', 'discount'],
};

export function normalizeLeadDetails(formType: string, value: unknown): Record<string, unknown> {
  const raw = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
  const details: Record<string, unknown> = {};
  for (const key of DETAIL_FIELDS[formType] ?? []) {
    if (raw[key] !== undefined) details[key] = raw[key];
  }
  if (formType === 'contact-lead' || formType === 'referral') {
    details.notes = textOrNotProvided(raw.notes);
  }
  if (formType === 'referral') {
    const homeowner = raw.referredHomeowner;
    if (homeowner && typeof homeowner === 'object' && !Array.isArray(homeowner)) {
      const source = homeowner as Record<string, unknown>;
      const person: Record<string, unknown> = {};
      for (const key of ['firstName', 'lastName', 'phone', 'address1', 'city', 'state', 'zip']) {
        if (source[key] !== undefined) person[key] = source[key];
      }
      details.referredHomeowner = { ...person, address2: normalizeAddress2(source.address2) };
    }
  }
  return details;
}
