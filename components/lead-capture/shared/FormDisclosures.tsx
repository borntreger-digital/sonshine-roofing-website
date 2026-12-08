'use client';

import {
  SMS_DISCLOSURE_TEXT,
  SmsConsentFooter,
  type SmsConsentFieldsClassNames,
} from './SmsConsentFields';
import { cn } from '@/lib/utils';

type Props = {
  className?: string;
  classNames?: Partial<SmsConsentFieldsClassNames>;
  includeSms?: boolean;
  subject?: 'project' | 'feedback';
};

/** Informational copy sits below the card; interactive consent stays with its fields. */
export default function FormDisclosures({ className, classNames, includeSms = true, subject = 'project' }: Props) {
  return (
    <div data-form-disclosures className={cn('mt-4 space-y-4', className)}>
      {includeSms ? (
        <p className={cn('text-xs text-slate-500', classNames?.sharedDisclosure)}>{SMS_DISCLOSURE_TEXT}</p>
      ) : null}
      <SmsConsentFooter classNames={classNames} subject={subject} includeSmsTerms={includeSms} />
    </div>
  );
}
