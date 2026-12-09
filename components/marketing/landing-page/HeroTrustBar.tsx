// IMPORTS
import StaticImage from '@/components/media/StaticImage';
import SmartLink from '@/components/utils/SmartLink';
import { SECTION_HEADING, SECTION_SUBTITLE } from '@/components/location/sectionStyles';
import { renderHighlight } from '@/components/utils/renderHighlight';

// BADGES STYLES
const BADGE_TITLE_STYLES = 'text-xl text-slate-800';
const BADGE_SUBTITLE_STYLES = 'text-slate-600 text-base mb-4';
const BADGE_CARD_STYLES =
  'flex-col items-center gap-2 rounded-xl border border border-blue-100 bg-white p-6 text-center shadow-md';
const BADGE_IMAGE_WRAPPER = 'relative flex h-32 w-full items-center justify-center';
const BADGE_IMAGE_CLASS = 'h-full w-auto max-w-[300px] object-contain drop-shadow-xs';
const BADGE_IMAGE_SIZES =
  '(min-width: 1280px) 200px, (min-width: 1024px) 180px, (min-width: 768px) 33vw, 50vw';

// HEADINGS
const HEADING = 'Expert Residential Roofing Contractor';
const HEADING_HIGHLIGHT = 'Residential Roofing';

// BADGE ARRAY
const BADGES = [
  {
    id: 'badge-1',
    label: 'GAF Master Elite Certified',
    subtitle: 'Industry-leading warranties and premium roofing materials you can rely on.',
    href: 'https://www.gaf.com/en-us/roofing-contractors/residential/sonshine-roofing-inc-1104247',
    src: 'static:gaf-master-elite-contractor-seal',
    alt: 'GAF Master Elite Contractor Seal',
  },
  {
    id: 'badge-4',
    label: 'My Safe FL Home Certified',
    subtitle:
      'Prepare for hurricane season and save thousands in insurance costs and wind mitigation services.',
    href: 'https://mysafeflhome.com',
    src: 'static:my-safe-fl-home-logo',
    alt: 'My Safe FL Home Certified Roofing Contractor in Florida',
  },
  {
    id: 'badge-3',
    label: 'A+ Rating with the BBB',
    subtitle: 'Stability and a longstanding reputation in the community.',
    href: 'https://www.bbb.org/us/fl/sarasota/profile/roofing-contractors/sonshine-roofing-inc-0653-6096353/#sealclick',
    src: 'static:bbb-a-plus-accredited-business-seal',
    alt: 'A+ Rated Roofing Contractor with the Better Business Bureau',
  },
  {
    id: 'badge-2',
    label: 'Best Roofers in Sarasota Award (2025)',
    subtitle:
      'Forbes affiliate Expertise.com has recognized our best-in-class customer service and workmanship.',
    href: 'https://www.expertise.com/fl/sarasota/roofing',
    src: 'https://res.cloudinary.com/expertise-com/image/upload/v1767650446/remote_media/assets/awards/fl_sarasota_roofing_2026.svg',
    alt: 'Expertise.com Best Roofers in Sarasota Award (2025)',
  },
] as const;

const RENDERED_HEADING = renderHighlight(HEADING, HEADING_HIGHLIGHT)

export default async function HeroTrustBar() {
  return (
    <section aria-label="Trust indicators and recognitions" className="py-12">
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4">
        <h2 className={`mx-auto ${SECTION_HEADING}`}>
          {RENDERED_HEADING}
        </h2>
        <p className={SECTION_SUBTITLE}>
          We never use subcontractors&mdash;period. Our expert in-house roofing crews use the
          utmost care and proven techniques when working on your home.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BADGES.map((badge) => (
            <SmartLink
              key={badge.id}
              href={badge.href}
              title={badge.alt}
              className={BADGE_CARD_STYLES}
            >
              <h3 className={BADGE_TITLE_STYLES}>{badge.label}</h3>
              <p className={BADGE_SUBTITLE_STYLES}>{badge.subtitle}</p>
              {badge.src ? (
                <div className={BADGE_IMAGE_WRAPPER}>
                  <StaticImage
                    src={badge.src}
                    alt={badge.src.startsWith('static:') ? undefined : badge.alt}
                    width={220}
                    height={80}
                    sizes={BADGE_IMAGE_SIZES}
                    className={BADGE_IMAGE_CLASS}
                  />
                </div>
              ) : (
                <p className="text-xs text-slate-400">Artwork coming soon</p>
              )}
            </SmartLink>
          ))}
        </div>
      </div>
    </section>
  );
}
