import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import SmartLink from '@/components/utils/SmartLink';
import { renderHighlight } from '@/components/utils/renderHighlight';
import { SECTION_HEADING, SECTION_SUBTITLE } from '@/components/location/sectionStyles';
import { SERVICE_NAVIGATION_CARDS } from './service-navigation-data';
import {
  PROJECT_OPTION_CARD_BASE_CLASS,
  PROJECT_OPTION_CARD_UNSELECTED_CLASS,
  ProjectOptionCardContent,
} from '@/components/lead-capture/lead-form/ProjectOptionCard';

type Props = {
  heading?: string;
  description?: string;
  headingId?: string;
  highlightText?: string | readonly string[];
  embedded?: boolean;
  trustPills?: ReactNode;
};

export default function ServiceNavigation({
  heading = 'Roofing Services', headingId, highlightText, embedded = false, trustPills,
  description = 'Explore our roofing services and homeowner resources to find the right next step.',
}: Props = {}) {
  return (
    <section aria-labelledby={headingId} className={embedded ? 'w-full' : 'w-full bg-linear-to-b from-[#eefbff] via-[#dff6ff] to-[#cef3ff] py-12'}>
      <div className={embedded ? 'mx-auto max-w-7xl' : 'mx-auto max-w-7xl px-4'}>
        <div className="mx-auto max-w-3xl text-center">
          <h2 id={headingId} className={SECTION_HEADING}>
            {renderHighlight(heading, highlightText)}
          </h2>
          <p className={SECTION_SUBTITLE}>
            {description}
          </p>
          {trustPills}
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SERVICE_NAVIGATION_CARDS.map((card) => (
            <SmartLink
              key={card.href}
              href={card.href}
              className={`${PROJECT_OPTION_CARD_BASE_CLASS} ${PROJECT_OPTION_CARD_UNSELECTED_CLASS}`}
            >
              <ProjectOptionCardContent option={card} headingLevel={3} variant="navigation" />
              <span className="mt-auto inline-flex items-center gap-2 px-4 pb-4 pt-2 text-sm font-semibold text-(--brand-blue)">
                Learn more
                <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
              </span>
            </SmartLink>
          ))}
        </div>
      </div>
    </section>
  );
}
