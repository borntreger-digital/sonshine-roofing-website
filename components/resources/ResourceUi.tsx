import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function ResourceSearchPanel({ children }: { children: ReactNode }) {
  return (
    <div>
      {children}
    </div>
  );
}

export function ResourceSearchField({
  label,
  clearButton,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  clearButton?: ReactNode;
}) {
  return (
    <div role="search" aria-label={label}>
      <label htmlFor={input.id} className="mb-2 block text-sm font-semibold text-slate-800">
        {label}
      </label>
      <div className="relative">
        <input
          type="search"
          autoComplete="off"
          {...input}
          className={cn(
            'h-12 w-full min-w-0 rounded-lg border border-blue-200 bg-white pl-4 text-base text-slate-800 placeholder:text-slate-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--brand-blue) [&::-webkit-search-cancel-button]:appearance-none',
            input.className,
          )}
        />
        {clearButton}
      </div>
    </div>
  );
}

export const resourceClearButtonClass =
  '[[hidden]]:hidden absolute right-1 top-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-blue-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--brand-blue)';

export { GroupHeading as ResourceGroupHeading } from '@/components/ui/GroupHeading';
