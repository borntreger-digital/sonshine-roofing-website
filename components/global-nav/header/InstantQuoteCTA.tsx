"use client";

import SmartLink from "@/components/utils/SmartLink";
import { cn } from "@/lib/utils";
import { Zap } from "lucide-react";

export const INSTANT_QUOTE_CTA = {
  href: "/instant-quote",
  label: "60-sec Quote",
  className: "btn btn-inverse btn-lg gap-2 bg-neutral-900/60 font-display backdrop-blur-sm hover:bg-neutral-900/90",
  iconClassName: "h-4 w-4 text-(--brand-orange)",
} as const;

type InstantQuoteCTAProps = {
  className?: string;
  iconClassName?: string;
  onClick?: () => void;
};

export function InstantQuoteCTA({
  className,
  iconClassName,
  onClick,
}: InstantQuoteCTAProps) {
  return (
    <SmartLink
      href={INSTANT_QUOTE_CTA.href}
      className={cn(INSTANT_QUOTE_CTA.className, className)}
      onClick={onClick}
    >
      <Zap className={cn(INSTANT_QUOTE_CTA.iconClassName, iconClassName)} aria-hidden="true" />
      {INSTANT_QUOTE_CTA.label}
    </SmartLink>
  );
}
