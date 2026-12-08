export type ProjectType = 'repair' | 'retail' | 'maintenance' | 'something-else';

export function isProjectType(value: string | null | undefined): value is ProjectType {
  return value === 'repair' || value === 'retail' || value === 'maintenance' || value === 'something-else';
}

export type ProjectOption = {
  value: ProjectType;
  label: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
};

export const PROJECT_OPTIONS: readonly ProjectOption[] = [
  {
    value: 'repair',
    label: 'Roof Repair',
    description: 'Schedule an estimate',
    imageSrc: 'static:stained-roof-decking-and-framing',
    imageAlt: 'Roof Leak in Attic',
  },
  {
    value: 'retail',
    label: 'Roof Replacement',
    description: 'Schedule an estimate',
    imageSrc: 'static:gray-roof-home-aerial',
    imageAlt: 'Example image of a tile roof replacement in Sarasota',
  },
  {
    value: 'maintenance',
    label: 'Roof Inspection',
    description: 'Tip-Top Roof Check-up',
    imageSrc: 'static:skylight-shingle-repair',
    imageAlt: 'Technician performing light roof repairs and an inspection',
  },
  {
    value: 'something-else',
    label: 'Something Else',
    description: "Warranties, Skylights, Financing",
    imageSrc: 'static:colorful-question-mark-pattern',
    imageAlt: 'Homeowner talking with a roofing advisor',
  },
];

export const STANDARD_ROOF_AGE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: '0-5-years', label: '0-5 yrs' },
  { value: '5-10-years', label: '5-10 yrs' },
  { value: '10-15-years', label: '10-15 yrs' },
  { value: '15-20-years', label: '15-20 yrs' },
  { value: '20-plus-years', label: '20+ yrs' },
  { value: 'not-sure', label: 'Not sure' },
];

function formatFallbackLabel(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getRoofAgeLabelForDisplay(roofAge: string): string | null {
  if (!roofAge) return null;
  const option = STANDARD_ROOF_AGE_OPTIONS.find((item) => item.value === roofAge);
  return option?.label ?? (formatFallbackLabel(roofAge) || null);
}
