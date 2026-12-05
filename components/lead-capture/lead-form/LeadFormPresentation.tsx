import { Mail } from 'lucide-react';
import { renderHighlight } from '@/components/utils/renderHighlight';

export const INPUT_BASE_CLASS =
  'mt-2 w-full rounded-lg border border-blue-100 px-4 py-2 text-base shadow-xs focus:border-(--brand-blue) focus:ring-2 focus:ring-(--brand-blue)/30';
export const INPUT_ERROR_CLASS = 'border-red-300 focus:border-red-400 focus:ring-red-200';
export const FORM_PANEL_CLASS = 'mx-auto w-full rounded-xl border border-blue-100 bg-white shadow-md';
export const FORM_SUBMIT_CLASS = 'btn btn-brand-orange btn-lg w-full';
export const NOTES_INPUT_CLASS =
  'mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-base shadow-xs focus:border-(--brand-blue) focus:ring-2 focus:ring-(--brand-blue)/30';

export function LeadFormHeader({
  title = 'Contact Our Office',
  titleHighlight = 'Our Office',
  description = "We respond within 30 minutes during business hours. After hours, we'll contact you in the next business day.",
}: {
  title?: string;
  titleHighlight?: string;
  description?: string;
}) {
  return (
    <div className="rounded-t-xl border-b border-blue-100 bg-linear-to-r from-sky-50 via-white to-amber-50 p-6">
      <h2 className="flex items-center gap-2 text-3xl font-bold">
        <Mail className="heading-icon shrink-0 text-(--brand-blue)" aria-hidden="true" />
        <span>{renderHighlight(title, titleHighlight)}</span>
      </h2>
      <p className="mt-1 pb-2 text-sm text-slate-500 md:text-base">{description}</p>
    </div>
  );
}
