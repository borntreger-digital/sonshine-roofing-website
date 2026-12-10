import { Children, cloneElement, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import type { AccordionProps } from './Accordion';
import { GroupHeading } from './GroupHeading';
import { cn } from '@/lib/utils';

type Props = Omit<HTMLAttributes<HTMLElement>, 'children' | 'title'> & {
  /** Direct Accordion children keep their refs, IDs and content. */
  children: ReactElement<AccordionProps> | ReactElement<AccordionProps>[];
  title?: ReactNode;
  headingId?: string;
  headingLevel?: 2 | 3 | 4;
  count?: ReactNode;
  countClassName?: string;
};

/** Initial state belongs to the group; subsequent native toggles stay independent. */
export function AccordionGroup({ children, title, headingId, headingLevel, count, countClassName, className, ...props }: Props) {
  const items = Children.toArray(children) as ReactElement<AccordionProps>[];
  return (
    <section
      {...props}
      aria-labelledby={headingId ?? props['aria-labelledby']}
      className={cn('overflow-hidden rounded-xl border border-blue-200 bg-white shadow-xs', className)}
      data-accordion-group
    >
      {title ? <GroupHeading title={title} id={headingId} headingLevel={headingLevel} count={count} countClassName={countClassName} /> : null}
      <div className="divide-y divide-blue-100 px-4 md:px-5">
        {items.map((item, index) => cloneElement(item, { variant: 'grouped', defaultOpen: index === 0, open: undefined }))}
      </div>
    </section>
  );
}
