'use client';

import { FormEvent, useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import {
  DEFAULT_PREFERRED_CONTACT,
  buildContactLeadForwardPayload,
  buildContactLeadSuccessPayload,
  formatPhoneExample,
  mapLeadApiFieldErrors,
  persistLeadSuccessCookie,
  sanitizePhoneInput,
  submitLead,
  type SmsConsentFieldValue,
  validateContactIdentityDraft,
  validateSmsConsentDraft,
} from '@/lib/lead-capture/contact-lead';
import { useUtmParams } from '@/components/lead-capture/useUtmParams';
import { redirectToThankYou } from '@/lib/lead-capture/thank-you';
import LeadFormEnding from '@/components/lead-capture/shared/LeadFormEnding';
import FormDisclosures from '@/components/lead-capture/shared/FormDisclosures';
import { useLeadFormErrorFocus } from '@/components/lead-capture/shared/useLeadFormErrorFocus';
import { renderHighlight } from '@/components/utils/renderHighlight';
import { cn } from '@/lib/utils';
import { useSiteSettings } from '@/lib/content/site-settings-context';
import LeadFormVerification from './LeadFormVerification';
import { useLeadVerification } from './useLeadVerification';
import { PROJECT_OPTIONS } from './project-options';
import { isProjectType, validateProjectTypeDraft, type ProjectType } from '@/lib/lead-capture/project-type';

const HERO_INPUT_BASE_CLASS =
  'mt-2 w-full rounded-lg border border-white/12 bg-white/80 px-4 py-3 text-base text-slate-900 shadow-none placeholder:text-slate-500 focus:border-(--brand-orange) focus:ring-4 focus:ring-(--brand-orange)/15';
const INPUT_ERROR_CLASS = 'border-red-300 focus:border-red-400 focus:ring-red-200';
const HERO_PANEL_CLASS =
  'mt-8 sm:mt-0 rounded-xl border border-blue-100/50 bg-[#0045d7]/5 p-5 shadow-none ring-1 ring-white/5 backdrop-blur-xl sm:p-6';
const HERO_SMS_CLASS_NAMES = {
  root: 'space-y-5',
  cards: 'space-y-3',
  card: 'p-0 border-none bg-transparent',
  cardError: 'border-red-400/50',
  label: 'text-sm font-semibold leading-6 text-slate-300',
  options: 'mt-4 flex flex-wrap gap-3',
  optionLabel:
    'inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/4 px-4 py-2.5 text-slate-300 focus-within:ring-2 focus-within:ring-(--brand-orange)',
  optionLabelSelected: 'border-slate-200 bg-(--brand-orange) text-(--brand-orange-foreground) hover:bg-(--brand-orange-hover)',
  radio: 'sr-only',
  optionText: 'text-sm font-semibold leading-none',
  optionTextSelected: 'text-inherit',
  sharedDisclosure: 'text-xs leading-5 text-slate-400',
  error: 'mt-2 text-sm font-medium text-red-200',
  footer: 'border-none pt-0 text-sm text-blue-100/70',
  footerText: 'max-w-136 text-xs leading-6',
  footerLinks: 'mt-3 font-semibold text-slate-300',
  footerLink: 'transition hover:text-(--brand-cyan)',
} as const;

type Status = 'idle' | 'submitting' | 'error';
type FormErrors = Record<string, string>;
type SetFormField = <K extends keyof FormState>(field: K, value: FormState[K]) => void;

type FormState = {
  projectType: ProjectType | '';
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  smsProjectConsent: SmsConsentFieldValue;
  smsMarketingConsent: SmsConsentFieldValue;
};

const INITIAL_STATE: FormState = {
  projectType: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  smsProjectConsent: '',
  smsMarketingConsent: '',
};

function readFormDraft(element: HTMLFormElement): FormState {
  const data = new FormData(element);
  const consent = (name: string): SmsConsentFieldValue => {
    const value = data.get(name);
    return value === 'yes' || value === 'no' ? value : '';
  };
  const projectType = data.get('projectType');
  return {
    projectType: isProjectType(projectType) ? projectType : '',
    firstName: String(data.get('firstName') || ''),
    lastName: String(data.get('lastName') || ''),
    email: String(data.get('email') || ''),
    phone: sanitizePhoneInput(String(data.get('phone') || '')),
    smsProjectConsent: consent('smsProjectConsent'),
    smsMarketingConsent: consent('smsMarketingConsent'),
  };
}

type LeadFormAlertProps = {
  message: string | null;
};

function LeadFormAlert({ message }: LeadFormAlertProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      tabIndex={-1}
      className="mt-5 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100"
    >
      {message}
    </div>
  );
}

type LeadFormContactFieldsProps = {
  form: FormState;
  errors: FormErrors;
  onFieldChange: SetFormField;
};

function LeadFormContactFields({ form, errors, onFieldChange }: LeadFormContactFieldsProps) {
  const labelClassName = 'block text-sm font-semibold text-slate-300';
  const phoneLabelClassName = 'mt-4 block text-sm font-semibold text-slate-300';
  const inputClassName = HERO_INPUT_BASE_CLASS;
  const errorClassName = 'mt-1 text-xs text-red-200';

  const content = (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClassName}>
          First Name*
          <input
            type="text"
            name="firstName"
            aria-invalid={Boolean(errors.firstName)}
            aria-describedby={errors.firstName ? 'firstName-error' : undefined}
            autoComplete="given-name"
            value={form.firstName}
            onChange={(event) => onFieldChange('firstName', event.target.value)}
            className={cn(inputClassName, errors.firstName && INPUT_ERROR_CLASS)}
            placeholder="First Name"
          />
          {errors.firstName ? <span id="firstName-error" className={errorClassName}>{errors.firstName}</span> : null}
        </label>

        <label className={labelClassName}>
          Last Name*
          <input
            type="text"
            name="lastName"
            aria-invalid={Boolean(errors.lastName)}
            aria-describedby={errors.lastName ? 'lastName-error' : undefined}
            autoComplete="family-name"
            value={form.lastName}
            onChange={(event) => onFieldChange('lastName', event.target.value)}
            className={cn(inputClassName, errors.lastName && INPUT_ERROR_CLASS)}
            placeholder="Last Name"
          />
          {errors.lastName ? <span id="lastName-error" className={errorClassName}>{errors.lastName}</span> : null}
        </label>
      </div>

      <label className={phoneLabelClassName}>
        Email*
        <input
          type="email"
          name="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'email-error' : undefined}
          autoComplete="email"
          value={form.email}
          onChange={(event) => onFieldChange('email', event.target.value)}
          className={cn(inputClassName, errors.email && INPUT_ERROR_CLASS)}
          placeholder="example@domain.com"
        />
        {errors.email ? <span id="email-error" className={errorClassName}>{errors.email}</span> : null}
      </label>

      <label className={phoneLabelClassName}>
        Phone Number*
        <input
          type="tel"
          name="phone"
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? 'phone-error' : undefined}
          autoComplete="tel"
          value={form.phone}
          onChange={(event) => onFieldChange('phone', sanitizePhoneInput(event.target.value))}
          className={cn(inputClassName, errors.phone && INPUT_ERROR_CLASS)}
          inputMode="tel"
          placeholder={`Example: ${formatPhoneExample(form.phone)}`}
        />
        {errors.phone ? <span id="phone-error" className={errorClassName}>{errors.phone}</span> : null}
      </label>
    </>
  );

  return <div className="mt-6">{content}</div>;
}

type LeadFormSubmitSectionProps = {
  status: Status;
  waiting: boolean;
};

function LeadFormSubmitSection({ status, waiting }: LeadFormSubmitSectionProps) {
  const isSubmitting = status === 'submitting';
  const busy = isSubmitting || waiting;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <button
        type="submit"
        disabled={busy}
        className="btn btn-brand-orange btn-lg w-full"
        data-icon-affordance="right"
      >
        {waiting ? 'Verifying…' : isSubmitting ? 'Sending…' : 'Submit'}
        {!busy ? (
          <ArrowRight className="ml-2 h-4 w-4 icon-affordance" aria-hidden="true" />
        ) : null}
      </button>
    </div>
  );
}

export default function EstimateRequestForm() {
  const { phone, phoneHref } = useSiteSettings();
  const projectErrorId = useId();
  const pathname = usePathname() || '/';
  const utm = useUtmParams();
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<FormErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const { formRef, focusErrors } = useLeadFormErrorFocus();
  const [status, setStatus] = useState<Status>('idle');
  const verification = useLeadVerification();
  const requestInFlight = useRef(false);
  const retryIdentity = useRef<{ draft: string; leadId: string } | null>(null);

  const formHeading = 'Book a FREE Estimate';
  const renderedFormHeading = renderHighlight(formHeading, 'FREE', 'text-(--brand-cyan)');

  const setField: SetFormField = (field, value) => {
    verification.cancel();
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field as string]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field as string];
        return next;
      });
    }
  };

  const submitVerified = async (draft: FormState, honeypot: string, cfToken: string) => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    const draftKey = JSON.stringify({ draft, honeypot, pathname });
    setStatus('submitting');
    setGlobalError(null);
    const payload = buildContactLeadForwardPayload({
      sri_lead_id: retryIdentity.current?.draft === draftKey ? retryIdentity.current.leadId : undefined,
      submittedAt: new Date().toISOString(),
      source: {
        page: pathname,
        utm_source: utm.source || undefined,
        utm_medium: utm.medium || undefined,
        utm_campaign: utm.campaign || undefined,
      },
      contact: {
        firstName: draft.firstName,
        lastName: draft.lastName,
        email: draft.email,
        phone: draft.phone,
      },
      smsConsent: {
        smsProjectConsent: draft.smsProjectConsent,
        smsMarketingConsent: draft.smsMarketingConsent,
      },
      details: { projectType: draft.projectType },
      preferredContact: DEFAULT_PREFERRED_CONTACT,
      formVariant: 'heroEmbedded',
      antiSpam: {
        cfToken,
        hp_field: honeypot || undefined,
      },
    });

    retryIdentity.current = { draft: draftKey, leadId: payload.sri_lead_id };

    const result = await submitLead(payload, {
      gtmEvent: {
        event: 'lead_form_submitted',
        projectType: draft.projectType,
        helpTopics: '',
        intent: 'free-estimate',
      },
      metaPixelEvents: ['Lead', 'Contact'],
    });

    if (!result.ok) {
      requestInFlight.current = false;
      verification.reset();
      focusErrors();
      setStatus('error');
      setGlobalError(result.error || `We could not send your request. Please call us at ${phone}.`);
      if (result.fieldErrors) {
        const serverErrors = mapLeadApiFieldErrors(result.fieldErrors);
        if (Object.keys(serverErrors).length) {
          setErrors(serverErrors);
        }
      }
      return;
    }

    persistLeadSuccessCookie(buildContactLeadSuccessPayload({ projectType: draft.projectType }));
    redirectToThankYou(payload);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    verification.activate();
    if (requestInFlight.current || verification.waiting) return;
    setErrors({});
    setGlobalError(null);

    // Autofill and restored browser values may arrive without a React change event.
    const data = new FormData(event.currentTarget);
    const draft = readFormDraft(event.currentTarget);
    setForm(draft);
    const validation = {
      ...validateContactIdentityDraft(draft, { emailRequired: true, phoneRequired: true }),
      ...validateSmsConsentDraft(draft),
      ...validateProjectTypeDraft(draft.projectType),
    };
    if (Object.keys(validation).length) {
      focusErrors();
      setErrors(validation);
      setGlobalError('Please complete the highlighted fields so we can follow up.');
      return;
    }
    const honeypot = String(data.get('company') || '');
    verification.runWhenVerified((token) => { void submitVerified(draft, honeypot, token); });
  };

  const handleInteraction = () => {
    // Preserve silent browser autofill before activation causes a controlled-input render.
    if (formRef.current) setForm(readFormDraft(formRef.current));
    verification.activate();
  };

  const handleDraftInput = (event: FormEvent<HTMLFormElement>) => {
    handleInteraction();
    // Turnstile's own controls/hidden fields must not cancel a queued submission.
    if (event.target instanceof HTMLInputElement &&
        Object.hasOwn(INITIAL_STATE, event.target.name)) verification.cancel();
  };

  const activateFocusedForm = useEffectEvent(() => {
    // Preserve a visitor's focus/autofill when interaction preceded hydration.
    if (formRef.current?.contains(document.activeElement)) handleInteraction();
  });
  useEffect(() => { activateFocusedForm(); }, []);

  const interactionProps = {
    onFocusCapture: handleInteraction,
    onPointerDownCapture: handleInteraction,
    onClickCapture: handleInteraction,
    onInputCapture: handleDraftInput,
    onChangeCapture: handleDraftInput,
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} {...interactionProps} noValidate>
      <input type="text" name="company" className="hidden" tabIndex={-1} autoComplete="off" />

      <div data-form-card className={HERO_PANEL_CLASS}>
        <div>
          <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-blue-50 sm:text-3xl">
            {renderedFormHeading}
          </h2>
          <p className="mt-1 max-w-lg leading-6 text-slate-300 text-lg">
            Tell us how to contact you and we&apos;ll reach out shortly.
          </p>
          <div className="mt-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-orange-300">
                Need help right now?
              </p>
              <p className="mt-1 text-lg text-slate-300">
                Call{' '}
                <a href={phoneHref} className="font-semibold text-blue-200">
                  {phone}
                </a>{' '}
                to reach our office.
              </p>
            </div>
          </div>
        </div>

        <LeadFormAlert message={globalError} />
        <fieldset className="mt-6 min-w-0" aria-invalid={Boolean(errors.projectType)} aria-describedby={errors.projectType ? projectErrorId : undefined}>
          <legend className="text-sm font-semibold text-slate-300">How can we help?*</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {PROJECT_OPTIONS.map((option) => (
              <label key={option.value} className={cn(
                'flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-3 py-3 text-center text-sm font-semibold leading-snug focus-within:ring-2 focus-within:ring-(--brand-orange)',
                form.projectType === option.value
                  ? 'border-slate-200 bg-(--brand-orange) text-(--brand-orange-foreground)'
                  : 'border-white/20 bg-white/4 text-slate-300 hover:bg-white/10',
              )}>
                <input type="radio" name="projectType" value={option.value}
                  checked={form.projectType === option.value} required
                  onChange={() => setField('projectType', option.value)}
                  aria-describedby={errors.projectType ? projectErrorId : undefined}
                  className="sr-only" />
                {option.label}
              </label>
            ))}
          </div>
          {errors.projectType && <p id={projectErrorId} className="mt-2 text-sm font-medium text-red-200">{errors.projectType}</p>}
        </fieldset>
        <LeadFormContactFields form={form} errors={errors} onFieldChange={setField} />
        <LeadFormEnding
          className="mt-6"
          verification={<LeadFormVerification verification={verification} />}
          actions={<LeadFormSubmitSection status={status} waiting={verification.waiting} />}
          consent={{
            classNames: HERO_SMS_CLASS_NAMES,
            smsProjectConsent: form.smsProjectConsent,
            smsMarketingConsent: form.smsMarketingConsent,
            onChange: (field, value) => setField(field, value),
            errors: {
              smsProjectConsent: errors.smsProjectConsent,
              smsMarketingConsent: errors.smsMarketingConsent,
            },
          }}
        />
      </div>
      <FormDisclosures className="mt-5 px-1" classNames={HERO_SMS_CLASS_NAMES} />
    </form>
  );
}
