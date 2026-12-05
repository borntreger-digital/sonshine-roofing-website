import StaticImage from '@/components/media/StaticMediaProvider';
import type { LeadNavigationCard, ProjectOption } from '@/components/lead-capture/lead-form/config';

export const PROJECT_OPTION_CARD_BASE_CLASS =
  'group flex h-full flex-col justify-between rounded-xl border bg-white text-left shadow-lg transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--brand-blue) focus-visible:ring-offset-2';
export const PROJECT_OPTION_CARD_UNSELECTED_CLASS =
  'border-blue-200 hover:-translate-y-0.5 hover:shadow-xl';
export const PROJECT_OPTION_CARD_SELECTED_CLASS = 'border-(--brand-blue) bg-blue-10 shadow-[0_10px_25px_rgba(15,76,129,0.12)]';

type ProjectOptionCardContentProps = {
  option: Pick<ProjectOption | LeadNavigationCard, 'label' | 'description' | 'imageSrc' | 'imageAlt' >;
  headingLevel?: 3 | 4;
};

export function ProjectOptionCardContent({ option, headingLevel = 4 }: ProjectOptionCardContentProps) {
  const { label, description, imageSrc } = option;
  const Heading = `h${headingLevel}` as 'h3' | 'h4';
  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-7/3 w-full overflow-hidden rounded-t-xl bg-slate-100">
        <StaticImage
          src={imageSrc}
          alt="" decorative crop
          fill
          sizes="(min-width: 1024px) 320px, 100vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </div>
      <div className="px-2 pb-2">
        <Heading className="text-sm mb-1 font-sans uppercase leading-none text-slate-800">{label}</Heading>
        <p className="text-xs sm:text-sm text-slate-500">{description}</p>
      </div>
    </div>
  );
}
