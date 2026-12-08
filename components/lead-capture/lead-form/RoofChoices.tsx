'use client';

import { cn } from '@/lib/utils';
import StaticImage from '@/components/media/StaticMediaProvider';
import { STANDARD_ROOF_AGE_OPTIONS } from './project-options';
import {
  ChoiceIndicator,
  SECTION_TITLE_BASE_CLASS,
  SECTION_EYELASH,
  PROJECT_OPTION_CARD_BASE_CLASS,
  PROJECT_OPTION_CARD_SELECTED_CLASS,
  PROJECT_OPTION_CARD_UNSELECTED_CLASS,
} from './ProjectOptionCard';
import { ROOF_TYPE_OPTIONS, type RoofTypeValue } from './roof-type-options';

export function RoofAgeChoices({ value: selectedValue, onChange, error }: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <section className="@container">
      <h3 className={SECTION_TITLE_BASE_CLASS}>How old is your roof?</h3>
      <p className={SECTION_EYELASH}>
        Share your roof&apos;s age or click &quot;Not sure.&quot;
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3 @sm:grid-cols-3 @4xl:grid-cols-6">
        {STANDARD_ROOF_AGE_OPTIONS.map(({ value, label }) => {
          const selected = selectedValue === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => onChange(value)}
              className={cn(
                PROJECT_OPTION_CARD_BASE_CLASS,
                selected
                  ? PROJECT_OPTION_CARD_SELECTED_CLASS
                  : PROJECT_OPTION_CARD_UNSELECTED_CLASS,
              )}
              aria-pressed={selected}
            >
              <span className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-3 text-sm font-semibold text-slate-800">
                {label}
                <ChoiceIndicator selected={selected} />
              </span>
            </button>
          );
        })}
      </div>
      {error && (
        <p className="mt-2 text-sm font-medium text-red-600">{error}</p>
      )}
    </section>
  );
}

export function RoofTypeChoices({ value: selectedValue, onChange }: {
  value: RoofTypeValue | '';
  onChange: (value: RoofTypeValue) => void;
}) {
  return (
    <section className="@container">
      <h3 className={SECTION_TITLE_BASE_CLASS}>
        What type of roof do you currently have?
      </h3>
      <p className={SECTION_EYELASH}>Helps us prep for your project</p>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ROOF_TYPE_OPTIONS.map(({ value, label, imageSrc }) => {
          const selected = selectedValue === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => onChange(value)}
              className={cn(
                PROJECT_OPTION_CARD_BASE_CLASS,
                selected
                  ? PROJECT_OPTION_CARD_SELECTED_CLASS
                  : PROJECT_OPTION_CARD_UNSELECTED_CLASS,
              )}
              aria-pressed={selected}
            >
              <span className="relative aspect-7/3 w-full overflow-hidden rounded-t-xl bg-slate-100">
                <StaticImage
                  src={imageSrc}
                  alt="" decorative crop fill
                  sizes="(min-width: 1024px) 220px, 50vw"
                  style={{ borderRadius: 0 }}
                  className="object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-105 motion-reduce:transition-none"
                />
                <span className="absolute right-1 top-1 rounded-full bg-white/90">
                  <ChoiceIndicator selected={selected} />
                </span>
              </span>
              <h4 className="flex min-h-11 w-full items-center justify-center px-1 py-2 text-center font-display text-xs font-semibold uppercase leading-snug text-slate-800 @sm:text-sm @lg:text-base">
                {label}
              </h4>
            </button>
          );
        })}
      </div>
    </section>
  );
}
