import { LEAD_CONVERSION_VALUES } from './conversion-values.ts';

export type ProjectType = keyof typeof LEAD_CONVERSION_VALUES;
export type SpecialOfferProjectType = Exclude<ProjectType, 'something-else'>;

export function isSpecialOfferProjectType(value: unknown): value is SpecialOfferProjectType {
  return value === 'retail' || value === 'repair' || value === 'inspection';
}

export function isProjectType(value: unknown): value is ProjectType {
  return typeof value === 'string' && Object.hasOwn(LEAD_CONVERSION_VALUES, value);
}

/** Accept old open forms/thank-you contexts; all new output uses inspection. */
export function normalizeProjectType(value: unknown): ProjectType | undefined {
  const normalized = typeof value === 'string' ? value.trim() : value;
  if (normalized === 'maintenance') return 'inspection';
  return isProjectType(normalized) ? normalized : undefined;
}

export function validateProjectTypeDraft(value: unknown): Record<string, string> {
  return isProjectType(value) ? {} : { projectType: 'Choose how we can help.' };
}

/** Temporary route compatibility with the existing GTM repair/replacement tags. */
export function getLegacyLeadType(projectType: ProjectType): 'roof_replacement' | 'roof_repair' | 'other' {
  if (projectType === 'retail') return 'roof_replacement';
  if (projectType === 'repair' || projectType === 'inspection') return 'roof_repair';
  return 'other';
}
