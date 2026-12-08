'use client';

import { cn } from '@/lib/utils';
import { STANDARD_ROOF_AGE_OPTIONS } from './project-options';
import {
  CHOICE_GRID_CLASS,
  ChoiceIndicator,
  ProjectOptionCardContent,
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
      <div className={CHOICE_GRID_CLASS}>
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
              <ProjectOptionCardContent option={{ label, imageSrc }} selected={selected} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
