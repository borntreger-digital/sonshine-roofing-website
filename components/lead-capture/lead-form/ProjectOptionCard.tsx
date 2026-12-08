import { Check } from 'lucide-react';
import StaticImage from '@/components/media/StaticMediaProvider';
import { cn } from '@/lib/utils';

export const PROJECT_OPTION_CARD_BASE_CLASS =
  'group relative flex h-full min-w-0 cursor-pointer flex-col rounded-xl border text-left shadow-sm transition-[border-color,background-color,box-shadow] duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--brand-blue) focus-visible:ring-offset-2 motion-reduce:transition-none';
export const PROJECT_OPTION_CARD_UNSELECTED_CLASS =
  'border-blue-200 bg-white hover:border-(--brand-blue) hover:shadow-md';
export const PROJECT_OPTION_CARD_SELECTED_CLASS =
  'border-(--brand-blue) bg-sky-50 ring-1 ring-(--brand-blue) shadow-sm';
export const SECTION_TITLE_BASE_CLASS = 'text-xl font-semibold tracking-wide text-slate-700 sm:text-2xl';
export const SECTION_EYELASH = 'my-1 text-sm text-slate-500';

export function ChoiceIndicator({ selected }: { selected: boolean }) {
  return (
    <span aria-hidden="true" className={cn(
      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
      selected ? 'border-(--brand-blue) bg-(--brand-blue) text-white' : 'border-slate-300 bg-white',
    )}>
      {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
    </span>
  );
}

type ProjectOptionCardContentProps = {
  option: { label: string; description?: string; imageSrc: string };
  headingLevel?: 3 | 4;
  variant?: 'choice' | 'compact' | 'navigation';
  selected?: boolean;
};

export function ProjectOptionCardContent({ option, headingLevel = 4, variant = 'choice', selected }: ProjectOptionCardContentProps) {
  const { label, description, imageSrc } = option;
  const Heading = `h${headingLevel}` as 'h3' | 'h4';
  const navigation = variant === 'navigation';
  if (variant === 'compact') {
    return (
      <div className="flex w-full min-w-0 flex-col">
        <div className="relative aspect-7/3 w-full overflow-hidden rounded-t-xl bg-slate-100">
          <StaticImage
            src={imageSrc}
            alt="" decorative crop fill
            sizes="(min-width: 1024px) 220px, 50vw"
            style={{ borderRadius: 0 }}
            className="object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-105 motion-reduce:transition-none"
          />
          {selected !== undefined && (
            <span className="absolute right-1 top-1 rounded-full bg-white/90">
              <ChoiceIndicator selected={selected} />
            </span>
          )}
        </div>
        <div className="space-y-2 px-1 py-2 @sm:p-2 @lg:p-3">
          <Heading className="flex min-h-11 items-center justify-center text-center font-display text-xs font-semibold uppercase leading-snug text-slate-800 [overflow-wrap:anywhere] @sm:text-sm @lg:text-base">
            {label}
          </Heading>
          {description && <p className="text-center text-xs leading-relaxed text-slate-600 [overflow-wrap:anywhere] @lg:text-sm">{description}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="flex w-full min-w-0 flex-col">
      <div className="relative aspect-7/3 w-full overflow-hidden rounded-t-xl bg-slate-100">
        <StaticImage
          src={imageSrc}
          alt="" decorative crop
          fill
          sizes={navigation ? '(min-width: 1024px) 420px, (min-width: 768px) 50vw, 100vw' : '(min-width: 1024px) 240px, 50vw'}
          // The wrapper clips the top corners; override prose image rounding here.
          style={{ borderRadius: 0 }}
          className="object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-105 motion-reduce:transition-none"
        />
      </div>
      <div className={navigation ? 'space-y-2 p-4' : 'space-y-2 p-3'}>
        <div className="flex items-start justify-between gap-2">
          <Heading className={cn('min-w-0 font-display font-semibold uppercase leading-snug text-slate-800', navigation ? 'text-xl' : 'text-base')}>
            {label}
          </Heading>
          {selected !== undefined && <ChoiceIndicator selected={selected} />}
        </div>
        {description && <p className="text-sm leading-relaxed text-slate-600">{description}</p>}
      </div>
    </div>
  );
}
