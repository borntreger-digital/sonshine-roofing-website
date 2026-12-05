import copyStyles from '@/components/marketing/Copy.module.css';
import { staticImage } from '@/lib/content/static-media';
import { imageBackground } from '@/lib/content/public-image';
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import ReviewSummary from '@/components/reviews-widget/ReviewSummary';

type HeroProps = {
  typography?: "default" | "marketing";
  title: string;
  subtitle?: string;
  metadata?: ReactNode;
  imageSrc?: string;
  imagePosition?: string;
  justifyStart?: boolean
  showReviewSummary?: boolean;
  className?: string;
  children?: ReactNode;
};

const FALLBACK_IMAGE = "static:red-tile-roof-aerial-wide";

/**
 * Base hero for service/resource/blog/project pages.
 * Example:
 * <Hero title="Project Spotlight" subtitle="Roofing done right" />
 */
export default function Hero({
  title,
  typography = "default",
  subtitle,
  metadata,
  imageSrc = FALLBACK_IMAGE,
  imagePosition,
  justifyStart = false,
  showReviewSummary = true,
  className,
  children,
}: HeroProps) {
    const TEXT_CONTAINER = justifyStart
    ? "text-left items-start mx-auto max-w-6xl space-y-6"
    : "text-center items-center mx-auto max-w-5xl space-y-6";

  return (
    <>
      <section
        className={cn(
          "relative isolate overflow-hidden bg-slate-950 text-white",
          "shadow-[inset_0_-20px_60px_rgba(0,0,0,0.3)]",
          className,
        )}
      >
        <div
          className="absolute inset-0 -z-20 bg-cover bg-top"
          style={imageSrc.startsWith('static:') ? imageBackground(staticImage(imageSrc), imagePosition) : { backgroundImage: `url(${imageSrc})` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 -z-10 bg-linear-to-b from-black/60 via-black/65 to-black/70"
          aria-hidden="true"
        />

        <div className="container-edge relative z-10 py-12 sm:py-16 md:py-20 lg:py-24">
          <div className={TEXT_CONTAINER}>
            <h1 className={cn("text-5xl md:text-6xl lg:text-7xl font-semibold text-white", typography === "marketing" && copyStyles.heroTitle)}>
              {title}
            </h1>
            {metadata ? (
              <div className={cn("flex", justifyStart ? "justify-start" : "justify-center")}>
                {metadata}
              </div>
            ) : null}
            {subtitle ? (
              <p
                className={cn(
                  "text-base md:text-lg leading-relaxed text-slate-200",
                  typography === "marketing" && copyStyles.lead,
                  justifyStart ? "mx-0 text-left" : "mx-auto text-center",
                )}
              >
                {subtitle}
              </p>
            ) : null}

            {showReviewSummary ? (
              <ReviewSummary tone="inverse" className={justifyStart ? 'justify-start' : 'justify-center'} />
            ) : null}

            {children ? <div className="pt-4">{children}</div> : null}
          </div>
        </div>
      </section>

      <div className="h-1 w-full bg-linear-to-r from-(--brand-blue) via-blue-500 to-blue-200" />
    </>
  );
}
