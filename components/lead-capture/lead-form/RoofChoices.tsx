'use client';

import { Check } from 'lucide-react';
import StaticImage from '@/components/media/StaticMediaProvider';
import { cn } from '@/lib/utils';
import { STANDARD_ROOF_AGE_OPTIONS } from './config';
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
      <div className="mt-3 grid gap-3 grid-cols-3 sm:grid-cols-6">
        {STANDARD_ROOF_AGE_OPTIONS.map(({ value, label }) => {
          const selected = selectedValue === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => onChange(value)}
              className={cn(
                'font-medium text-slate-600 rounded-lg border px-4 py-2 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2',
                selected
                  ? 'border-(--brand-blue) bg-(--brand-blue) text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
              )}
              aria-pressed={selected}
            >
              {label}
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
      <div className="mt-3 grid gap-3 grid-cols-2 sm:grid-cols-4">
        {ROOF_TYPE_OPTIONS.map(({ value, label, imageSrc }) => {
          const selected = selectedValue === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => onChange(value)}
              className={cn(
                'group flex flex-col gap-3 rounded-lg border px-4 py-4 text-left transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2',
                selected
                  ? 'border-(--brand-blue) bg-(--brand-blue)/5 shadow-[0_8px_20px_rgba(15,76,129,0.12)]'
                  : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md',
              )}
              aria-pressed={selected}
            >
              <div className="relative w-full overflow-hidden rounded-md bg-slate-100 aspect-5/2">
                <StaticImage
                  src={imageSrc}
                  alt="" decorative crop
                  fill
                  sizes="(min-width: 768px) 320px, 100vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-slate-900">{label}</p>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-white shadow-inner">
                  <Check
                    className={cn(
                      'h-4 w-4',
                      selected ? 'text-(--brand-blue)' : 'text-slate-300',
                    )}
                    aria-hidden="true"
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
