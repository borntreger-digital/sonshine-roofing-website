'use client';

import {
  SmsConsentDisclosure,
  SmsConsentFooter,
  type SmsConsentFieldsClassNames,
} from './SmsConsentFields';
import { cn } from '@/lib/utils';

type Props = {
  className?: string;
  classNames?: Partial<SmsConsentFieldsClassNames>;
  includeSms?: boolean;
  subject?: 'project' | 'feedback' | 'referral';
};

/** Informational copy sits below the card; interactive consent stays with its fields. */
export default function FormDisclosures({ className, classNames, includeSms = true, subject = 'project' }: Props) {
  return (
    <div data-form-disclosures className={cn('mt-4', className)}>
      {includeSms ? (
        <SmsConsentDisclosure classNames={classNames} subject={subject} />
      ) : (
        <SmsConsentFooter classNames={classNames} subject={subject} includeSmsTerms={false} />
      )}
    </div>
  );
}
