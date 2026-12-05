import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  ClipboardList,
  Droplets,
  Hammer,
  HandCoins,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  SunDim,
  TrendingUp,
  UserRoundSearch,
  Wrench,
} from 'lucide-react';
import type { SuccessMeta } from '@/lib/lead-capture/contact-lead';
import { parseLeadSuccessCookie } from '@/lib/lead-capture/contact-lead';

export type JourneyKey = 'repair' | 'retail' | 'maintenance' | 'something-else';

export type ProjectOption = {
  value: JourneyKey | 'financing-link' | 'project-gallery';
  label: string;
  eyebrow?: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  action: 'advance' | 'link';
  href?: string;
  imageSrc: string;
  imageAlt: string;
};

export type HelpOption = {
  value: string;
  label: string;
  description: string;
  icon: LucideIcon;
  imageSrc?: string;
  imageAlt?: string;
};

export type RoofAgeOption = {
  value: string;
  label: string;
};

export type JourneyConfig = {
  helpOptions: HelpOption[];
  roofAgeOptions: RoofAgeOption[];
  showHelpMulti: boolean;
  showRoofAge: boolean;
  showNotes: boolean;
  requireNotes: boolean;
  notesLabel: string;
  notesPlaceholder: string;
};

export type ResourceLink = {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
};

export type LeadFormUtmParams = {
  source?: string;
  medium?: string;
  campaign?: string;
};

export type LeadNavigationCard = {
  href: string;
  label: string;
  eyebrow?: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
};

export const PROJECT_OPTIONS: ProjectOption[] = [
  {
    value: 'repair',
    label: 'Roof Repair',
    description: 'GET A FREE ESTIMATE | Fast, Friendly, & Professional.',
    icon: Droplets,
    accent: 'border-rose-200 bg-rose-50 text-rose-600',
    action: 'advance',
    imageSrc: 'static:stained-roof-decking-and-framing',
    imageAlt: 'Roof Leak in Attic',
  },
  {
    value: 'retail',
    label: 'Roof Replacement',
    description: 'GET A FREE QUOTE | Shingle, Metal, Tile, & Flat,',
    icon: Hammer,
    accent: 'border-amber-200 bg-amber-50 text-amber-600',
    action: 'advance',
    imageSrc: 'static:gray-roof-home-aerial',
    imageAlt: 'Example image of a tile roof replacement in Sarasota',
  },
  {
    value: 'maintenance',
    label: 'Roof Inspection',
    description: 'Schedule a TIP TOP ROOF CHECK-UP | 18-point Inspection.',
    icon: Wrench,
    accent: 'border-emerald-200 bg-emerald-50 text-emerald-600',
    action: 'link',
    href: '/roof-inspection',
    imageSrc: 'static:skylight-shingle-repair',
    imageAlt: 'Technician performing light roof repairs and an inspection',
  },
  {
    value: 'financing-link',
    label: 'Browse Financing',
    description: 'Take a short quiz to discover your ideal financing plan. No credit check.',
    icon: HandCoins,
    accent: 'border-sky-200 bg-sky-50 text-sky-600',
    action: 'link',
    href: '/financing#get-started',
    imageSrc: 'static:financing-options-couple-wide',
    imageAlt: 'Homeowner couple reviewing roof financing options',
  },
  {
    value: 'project-gallery',
    label: 'See Our Past Work',
    description: 'See our Roofing Project Gallery | Shingle, Metal, & Tile',
    icon: Star,
    accent: 'border-purple-200 bg-purple-50 text-purple-600',
    action: 'link',
    href: '/project',
    imageSrc: 'static:shingle-tile-metal-roof-collage',
    imageAlt: 'Finished shingle, tile, and metal roofing projects showcasing past work',
  },
  {
    value: 'something-else',
    label: 'Something Else / Not Sure',
    description: "Warranties, Skylights, Roof Care Club membership",
    icon: MessageCircle,
    accent: 'border-violet-200 bg-violet-50 text-violet-600',
    action: 'advance',
    imageSrc: 'static:colorful-question-mark-pattern',
    imageAlt: 'Homeowner talking with a roofing advisor',
  },
];

export const LEAD_NAVIGATION_CARDS: LeadNavigationCard[] = [
  {
    href: '/roof-repair',
    label: 'Roof Repair',
    eyebrow: 'Free estimate',
    description: 'Fast, lasting roof repair for leaks, flashing, fascia, and storm damage.',
    imageSrc: 'static:stained-roof-decking-and-framing',
    imageAlt: 'Roof leak in an attic that needs repair',
  },
  {
    href: '/roof-replacement-sarasota-fl',
    label: 'Roof Replacement',
    eyebrow: 'Free estimate',
    description: 'Shingle, tile, metal, and flat roof replacements backed by strong warranties.',
    imageSrc: 'static:gray-roof-home-aerial',
    imageAlt: 'Florida home getting a roof replacement',
  },
  {
    href: '/roof-inspection',
    label: '18-Point Roof Inspection',
    eyebrow: 'Tip Top Roof Check-up',
    description: 'Licensed residential inspections to catch hidden leaks and storm damage early.',
    imageSrc: 'static:two-workers-on-tile-roof',
    imageAlt: 'Roofing technician performing an inspection',
  },
  {
    href: '/roof-maintenance',
    label: 'Roof Maintenance Plans',
    eyebrow: 'Roof Care Club',
    description: 'Prevent leaks, catch issues early, and extend roof life with scheduled upkeep.',
    imageSrc: 'static:skylight-shingle-repair',
    imageAlt: 'Roof maintenance helping homeowners save money',
  },
  {
    href: '/financing',
    label: 'Explore Financing',
    eyebrow: 'Flexible payments',
    description: 'Explore credit-based and equity-based roof financing with clear monthly options.',
    imageSrc: 'static:financing-options-couple-wide',
    imageAlt: 'Homeowners reviewing roof financing options together',
  },
  {
    href: '/homeowner-referral-program',
    label: 'Refer and Get Paid',
    eyebrow: '$250 referral reward',
    description: 'Refer a full roof replacement and learn how qualified homeowner referrals work.',
    imageSrc: 'static:smiling-man-holding-cash-banner',
    imageAlt: 'Homeowner referral program for full roof replacement projects',
  },
];

export const STANDARD_ROOF_AGE_OPTIONS: RoofAgeOption[] = [
  { value: '0-5-years', label: '0-5 years' },
  { value: '5-10-years', label: '5-10 years' },
  { value: '10-15-years', label: '10-15 years' },
  { value: '15-20-years', label: '15-20 years' },
  { value: '20-plus-years', label: '20+ years' },
  { value: 'not-sure', label: 'Not sure' },
];

const EMERGENCY_REPLACEMENT_HELP: HelpOption[] = [
  {
    value: 'active-leak',
    label: 'Water damage',
    description: 'There is water inside or the interior is compromised',
    icon: Droplets,
    imageSrc: 'static:peeling-ceiling-finish',
    imageAlt: 'Active roof leak with buckets catching water inside a home',
  },
  {
    value: 'aging-out',
    label: 'Aging roof',
    description: 'It’s close to the end of its lifespan and we want a plan',
    icon: SunDim,
    imageSrc: 'static:shingle-and-flat-roof-junction',
    imageAlt: 'Homeowner inspecting an older roof showing wear',
  },
  {
    value: 'just-researching',
    label: 'Researching options',
    description: 'Gathering ideas, timelines, and investment ranges',
    icon: TrendingUp,
    imageSrc: 'static:calculator-pen-printed-figures',
    imageAlt: 'Couple reviewing roofing options on a laptop',
  },
  {
    value: 'visible-damage',
    label: 'Exterior roof damage',
    description: 'Missing shingles, lifted tiles, or debris on the roof',
    icon: AlertTriangle,
    imageSrc: 'static:broken-red-roof-tiles',
    imageAlt: 'Close-up of shingles showing visible roof damage',
  },
  {
    value: 'inspection-needed',
    label: 'Need an inspection report',
    description: 'For insurance, warranty, or peace of mind before hurricane season',
    icon: ShieldCheck,
    imageSrc: 'static:roofing-worker-safety-harness',
    imageAlt: 'Roof inspector documenting findings on a clipboard',
  },
  {
    value: 'financing-options',
    label: 'Interested in financing',
    description: 'No credit check, personalized quiz, detailed monthly payment calculator',
    icon: HandCoins,
    imageSrc: 'static:financing-options-couple-banner',
    imageAlt: 'Homeowner discussing roofing financing options with advisor',
  },
];

const MAINTENANCE_HELP: HelpOption[] = [
  {
    value: 'inspection-needed',
    label: 'Need an inspection report',
    description: 'For insurance, warranty, or peace of mind before hurricane season',
    icon: ClipboardList,
    imageSrc: 'static:roofing-worker-safety-harness',
    imageAlt: 'Roof inspector documenting findings on a clipboard',
  },
  {
    value: 'visible-damage',
    label: 'Exterior roof damage',
    description: 'Missing shingles, lifted tiles, or debris on the roof',
    icon: AlertTriangle,
    imageSrc: 'static:broken-red-roof-tiles',
    imageAlt: 'Close-up of shingles showing visible roof damage',
  },
  {
    value: 'active-leak',
    label: 'Water damage',
    description: 'There is water inside or the interior is compromised',
    icon: Droplets,
    imageSrc: 'static:peeling-ceiling-finish',
    imageAlt: 'Active roof leak with buckets catching water inside a home',
  },
  {
    value: 'roof-care-club',
    label: 'I want to join the Roof Care Club',
    description: 'Yearly maintenance plan, documentation for insurance',
    icon: Sparkles,
    imageSrc: 'static:skylight-shingle-repair',
    imageAlt: 'Technician performing routine roof maintenance',
  },
];

export const JOURNEY_CONFIG: Record<JourneyKey, JourneyConfig> = {
  repair: {
    helpOptions: EMERGENCY_REPLACEMENT_HELP,
    roofAgeOptions: STANDARD_ROOF_AGE_OPTIONS,
    showHelpMulti: true,
    showRoofAge: true,
    showNotes: true,
    requireNotes: false,
    notesLabel: 'Anything else you’d like us to know?',
    notesPlaceholder: 'Example: We already have tarps down, or insurance adjuster scheduled Friday.',
  },
  retail: {
    helpOptions: EMERGENCY_REPLACEMENT_HELP,
    roofAgeOptions: STANDARD_ROOF_AGE_OPTIONS,
    showHelpMulti: true,
    showRoofAge: true,
    showNotes: true,
    requireNotes: false,
    notesLabel: 'Anything else you’d like us to know?',
    notesPlaceholder: 'Share anything that will help us prep for your project.',
  },
  maintenance: {
    helpOptions: MAINTENANCE_HELP,
    roofAgeOptions: STANDARD_ROOF_AGE_OPTIONS,
    showHelpMulti: true,
    showRoofAge: true,
    showNotes: true,
    requireNotes: false,
    notesLabel: 'Anything else you’d like us to know?',
    notesPlaceholder: 'Tell us about your maintenance goals or existing issues.',
  },
  'something-else': {
    helpOptions: [],
    roofAgeOptions: [],
    showHelpMulti: false,
    showRoofAge: false,
    showNotes: true,
    requireNotes: true,
    notesLabel: 'Explain your situation',
    notesPlaceholder: 'Use as much detail as you’d like.',
  },
};

const JOURNEY_RESOURCES: Partial<Record<JourneyKey, ResourceLink[]>> = {
  repair: [
    {
      label: 'Learn about roof repair',
      description: 'Costs, common issues, repair vs. replace',
      href: '/roof-repair',
      icon: Wrench,
    },
  ],
  retail: [
    {
      label: 'Learn about roof replacement',
      description: 'Warranties, materials, what to expect',
      href: '/roof-replacement-sarasota-fl',
      icon: Hammer,
    },
    {
      label: '60-sec Quote',
      description: 'Satellite measurements, select materials',
      href: '/instant-quote',
      icon: ClipboardList,
    },
  ],
  maintenance: [
    {
      label: 'Learn about roof inspection',
      description: 'Tip Top Roof Check-up',
      href: '/roof-inspection',
      icon: ClipboardList,
    },
    {
      label: 'Learn about roof maintenance',
      description: 'Roof Care Club',
      href: '/roof-maintenance',
      icon: Sparkles,
    },
  ],
  'something-else': [],
};

const UNIVERSAL_RESOURCES: ResourceLink[] = [
  {
    label: 'Explore financing options',
    description: 'Payment deferrals, low APR, fast approval',
    href: '/financing',
    icon: HandCoins,
  },
  {
    label: 'See our past work',
    description: 'Browse our project gallery, learn more about your aesthetic options',
    href: '/project',
    icon: Star,
  },
  {
    label: 'Learn about us',
    description: 'Who we are, our mission and values',
    href: '/about-sonshine-roofing',
    icon: UserRoundSearch,
  },
];

export function isJourneyKey(value: string | null | undefined): value is JourneyKey {
  if (!value) return false;
  return Object.prototype.hasOwnProperty.call(JOURNEY_CONFIG, value);
}

export function getJourneyConfig(projectType: string | null | undefined): JourneyConfig | null {
  if (!isJourneyKey(projectType)) return null;
  return JOURNEY_CONFIG[projectType];
}

export function getSuccessLinks(projectType: string): ResourceLink[] {
  if (!isJourneyKey(projectType)) return UNIVERSAL_RESOURCES;
  const specific = JOURNEY_RESOURCES[projectType] ?? [];
  return [...specific, ...UNIVERSAL_RESOURCES];
}

export function formatFallbackLabel(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getHelpTopicLabelsForDisplay(projectType: string, helpTopics: string[]): string[] {
  if (!helpTopics.length) return [];
  const journey = getJourneyConfig(projectType);
  if (!journey) return helpTopics.map((topic) => formatFallbackLabel(topic));
  const lookup = new Map(journey.helpOptions.map((option) => [option.value, option.label]));
  return helpTopics.map((topic) => lookup.get(topic) ?? formatFallbackLabel(topic));
}

export function getRoofAgeLabelForDisplay(projectType: string, roofAge: string): string | null {
  if (!roofAge) return null;
  const journey = getJourneyConfig(projectType);
  const option =
    STANDARD_ROOF_AGE_OPTIONS.find((item) => item.value === roofAge) ??
    journey?.roofAgeOptions.find((item) => item.value === roofAge);
  if (option) return option.label;
  return formatFallbackLabel(roofAge) || null;
}

export type LeadSuccessRestore = {
  formPreset: {
    projectType: string;
    helpTopics: string[];
    roofAge: string;
  };
  meta: SuccessMeta;
};

export function restoreLeadSuccessState(rawCookie?: string | null): LeadSuccessRestore | null {
  const parsed = parseLeadSuccessCookie(rawCookie ?? null);
  if (!parsed) return null;

  const projectType = parsed.projectType || '';
  if (!projectType) return null;

  const helpTopics = Array.isArray(parsed.helpTopics)
    ? parsed.helpTopics.filter((topic): topic is string => typeof topic === 'string')
    : [];
  const roofAge = typeof parsed.roofAge === 'string' ? parsed.roofAge : '';

  const helpTopicLabels =
    Array.isArray(parsed.helpTopicLabels) && parsed.helpTopicLabels.every((label) => typeof label === 'string')
      ? (parsed.helpTopicLabels as string[])
      : getHelpTopicLabelsForDisplay(projectType, helpTopics);

  const roofAgeLabel =
    typeof parsed.roofAgeLabel === 'string' && parsed.roofAgeLabel
      ? parsed.roofAgeLabel
      : getRoofAgeLabelForDisplay(projectType, roofAge);
  const notes = typeof parsed.notes === 'string' ? parsed.notes : null;
  const roofTypeLabel =
    typeof parsed.roofTypeLabel === 'string' && parsed.roofTypeLabel
      ? parsed.roofTypeLabel
      : null;

  return {
    formPreset: {
      projectType,
      helpTopics,
      roofAge,
    },
    meta: {
      projectType,
      helpTopicLabels,
      roofAgeLabel: roofAgeLabel || null,
      notes,
      roofTypeLabel,
    },
  };
}
