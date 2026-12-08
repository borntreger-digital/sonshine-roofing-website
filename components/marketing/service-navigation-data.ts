export type ServiceNavigationCard = {
  href: string;
  label: string;
  eyebrow?: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
};

export const SERVICE_NAVIGATION_CARDS: ServiceNavigationCard[] = [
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
    label: 'Roof Inspection',
    eyebrow: 'Tip Top Roof Check-up',
    description: 'Licensed residential inspections to catch hidden leaks and storm damage early.',
    imageSrc: 'static:two-workers-on-tile-roof',
    imageAlt: 'Roofing technician performing an inspection',
  },
  {
    href: '/roof-maintenance',
    label: 'Roof Maintenance',
    eyebrow: 'Roof Care Club',
    description: 'Prevent leaks, catch issues early, and extend roof life with scheduled upkeep.',
    imageSrc: 'static:skylight-shingle-repair',
    imageAlt: 'Roof maintenance helping homeowners save money',
  },
  {
    href: '/financing',
    label: 'Financing Program',
    eyebrow: 'Flexible payments',
    description: 'Explore credit-based and equity-based roof financing with clear monthly options.',
    imageSrc: 'static:financing-options-couple-wide',
    imageAlt: 'Homeowners reviewing roof financing options together',
  },
  {
    href: '/homeowner-referral-program',
    label: 'Referral Program',
    eyebrow: '$250 referral reward',
    description: 'Refer a full roof replacement and learn how qualified homeowner referrals work.',
    imageSrc: 'static:smiling-man-holding-cash-banner',
    imageAlt: 'Homeowner referral program for full roof replacement projects',
  },
];
