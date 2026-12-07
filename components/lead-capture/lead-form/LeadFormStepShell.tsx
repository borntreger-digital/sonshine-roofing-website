'use client';

import StaticImage from '@/components/media/StaticMediaProvider';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type LeadFormStepShellProps = {
  stepLabel: string;
  title: ReactNode;
  description: ReactNode;
  children: ReactNode;
  className?: string;
  headerFooter?: ReactNode;
  bottomSlot?: ReactNode;
};

export default function LeadFormStepShell({
  stepLabel,
  title,
  description,
  children,
  className,
  headerFooter,
  bottomSlot,
}: LeadFormStepShellProps) {
  return (
    <div className={cn('mx-auto w-full max-w-[1600px] overflow-hidden rounded-xl border border-blue-200 bg-sky-50 shadow-xl', className)}>
      <div className="border-b border-blue-100 bg-sky-100 p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-(--brand-blue)">{stepLabel}</p>
            <h3 className="mt-3 mb-4 text-2xl font-semibold text-slate-900 md:text-3xl">{title}</h3>
            <p className="mt-3 text-sm text-slate-600 md:text-base">{description}</p>
          </div>
          <div className="relative mb-4 aspect-21/9 h-6.75 w-19.75 sm:h-13.5 sm:w-39.5 shrink-0">
            <StaticImage
              src="static:sonshine-roofing-wordmark"
              alt="SonShine Roofing"
              width={158}
              height={54}
              className="absolute right-0 top-5"
            />
          </div>
        </div>
        {headerFooter}
      </div>

      <div className="p-6">{children}</div>

      {bottomSlot ? <div className="p-6">{bottomSlot}</div> : null}
    </div>
  );
}
