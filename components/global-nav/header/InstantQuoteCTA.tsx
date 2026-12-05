"use client";

import SmartLink from "@/components/utils/SmartLink";
import { cn } from "@/lib/utils";
import ClientStaticImage from "@/components/media/StaticMediaProvider";

export const INSTANT_QUOTE_CTA = {
  href: "/instant-quote",
  label: "QuickQuote",
  className: "btn btn-quickquote btn-sm gap-2 font-display",
} as const;

type InstantQuoteCTAProps = {
  className?: string;
  onClick?: () => void;
};

export function InstantQuoteCTA({
  className,
  onClick,
}: InstantQuoteCTAProps) {
  return (
    <SmartLink
      href={INSTANT_QUOTE_CTA.href}
      className={cn(INSTANT_QUOTE_CTA.className, className)}
      onClick={onClick}
    >
      <span className="shrink-0 overflow-hidden rounded-md bg-white" aria-hidden="true">
        <ClientStaticImage
          src="static:quickquote-brand-mark"
          decorative
          width={28}
          height={28}
          sizes="28px"
          className="h-7 w-7 object-contain"
        />
      </span>
      <span className="whitespace-nowrap">
        {INSTANT_QUOTE_CTA.label}<span aria-hidden="true">™</span>
      </span>
    </SmartLink>
  );
}
