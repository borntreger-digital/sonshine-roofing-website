'use client';

import StaticImage from '@/components/media/StaticMediaProvider';
import { cn } from '@/lib/utils';
import { STANDARD_ROOF_AGE_OPTIONS } from './config';
import {
  PROJECT_OPTION_CARD_BASE_CLASS,
  PROJECT_OPTION_CARD_SELECTED_CLASS,
  PROJECT_OPTION_CARD_UNSELECTED_CLASS,
} from './ProjectOptionCard';
import { ROOF_TYPE_OPTIONS, type RoofTypeValue } from './roof-type-options';

const SECTION_TITLE_BASE_CLASS = 'text-xl sm:text-2xl font-semibold tracking-wide text-slate-700';
const SECTION_EYELASH = 'text-sm my-1 text-slate-500';

export function RoofAgeChoices({ value: selectedValue, onChange, error }: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <section>
      <h3 className={SECTION_TITLE_BASE_CLASS}>How old is your roof?</h3>
      <p className={SECTION_EYELASH}>
        Share your roof&apos;s age or click &quot;Not sure.&quot;
      </p>
      <div className="mt-3 grid grid-cols-3 gap-4 sm:grid-cols-6">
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
              <span className="w-full px-3 py-3 text-center text-sm font-semibold font-sans uppercase text-slate-800">
                {label}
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
    <section>
      <h3 className={SECTION_TITLE_BASE_CLASS}>
        What type of roof do you currently have?
      </h3>
      <p className={SECTION_EYELASH}>Helps us prep for your project</p>
      <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4">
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
              <div className="flex w-full flex-col gap-2">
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
                  <p className="mb-1 font-semibold font-display uppercase leading-none text-slate-800">{label}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
