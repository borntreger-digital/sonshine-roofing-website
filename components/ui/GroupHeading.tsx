import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Props = {
  title: ReactNode;
  count?: ReactNode;
  id?: string;
  headingLevel?: 2 | 3 | 4;
  countClassName?: string;
};

/** Shared heading for divided resource and accordion groups. */
export function GroupHeading({ title, count, id, headingLevel = 2, countClassName }: Props) {
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  return (
    <div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-blue-50/50 px-4 py-4 md:px-5">
      <Heading id={id} className="min-w-0 text-2xl font-semibold leading-tight">
        {title}
      </Heading>
      {count != null ? (
        <span className={cn('shrink-0 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-slate-600', countClassName)}>
          {count}
        </span>
      ) : null}
    </div>
  );
}
