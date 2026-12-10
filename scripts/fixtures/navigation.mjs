// Expected published tree after the staged CMS navigation update.
export const plannedNavigation = [
  { label: 'About', href: '/about-sonshine-roofing' },
  { label: 'Roofing Services', children: [
    { label: 'Roof Replacement', href: '/roof-replacement-sarasota-fl' },
    { label: 'Roof Repair', href: '/roof-repair' },
    { label: 'Roof Inspection', href: '/roof-inspection' },
    { label: 'Roof Maintenance', href: '/roof-maintenance' },
  ] },
  { label: 'Project Gallery', href: '/project' },
  { label: 'Resources', children: [
    { label: 'Video Library', href: '/video-library' },
    { label: 'Blog', href: '/blog' },
    { label: 'Roofing Glossary', href: '/roofing-glossary' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Referral Program', href: '/homeowner-referral-program' },
  ] },
  { label: 'Financing', href: '/financing' },
  { label: 'Contact', href: '/contact-us' },
];
