import type { ProjectType } from '@/lib/lead-capture/project-type';
export { isProjectType, type ProjectType } from '@/lib/lead-capture/project-type';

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
    value: 'inspection',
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
