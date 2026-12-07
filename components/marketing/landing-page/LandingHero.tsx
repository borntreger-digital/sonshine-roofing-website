'use client';

import { Suspense, useMemo } from 'react';
import { ArrowDown, ArrowRight, ShieldCheck } from 'lucide-react';
import SmartLink from '@/components/utils/SmartLink';
import { renderHighlight } from '@/components/utils/renderHighlight';
import Image from 'next/image';
import LeadForm from '@/components/lead-capture/lead-form/LeadForm';
import { LeadFormFallback } from '@/components/lead-capture/lead-form/Fallback';
import {
  restoreLeadSuccessState,
  type LeadSuccessRestore,
} from '@/components/lead-capture/lead-form/config';
import { useSiteSettings } from '@/lib/content/site-settings-context';
import ReviewSummary from '@/components/reviews-widget/ReviewSummary';

type HeroProps = {
  variant?: 'home' | 'location';
  title?: string;
  highlightText?: string | readonly string[];
  description?: string;
};

export default function Hero({
  variant = 'home',
  title = 'The BEST Roofing Company in Sarasota, Manatee, and Charlotte Counties for over 39 years',
  highlightText = ['BEST', 'over 39 years'],
  description,
}: HeroProps) {
  const { heroImage, licenseNumber, licenseUrl } = useSiteSettings();
  const restoredSuccess = useMemo<LeadSuccessRestore | null>(() => restoreLeadSuccessState(), []);
  const renderedTitle = renderHighlight(title, highlightText, 'text-(--brand-cyan)');
  const licenseLink = licenseNumber && licenseUrl ? (
    <SmartLink
      href={licenseUrl}
      showExternalIcon
      className="mt-4 font-semibold text-xs md:text-sm tracking-wider text-orange-300"
    >
      <ShieldCheck aria-hidden="true" className="mr-1 inline h-3 w-3 text-orange-300" />
      INSURED | LICENSE #{licenseNumber}
    </SmartLink>
  ) : null;

  return (
    <section
      className="relative isolate h-auto overflow-hidden bg-black text-white"
    >
      {heroImage ? (
        <Image
          src={heroImage.url}
          alt={heroImage.description}
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="absolute inset-0 z-0 h-full w-full object-cover"
        />
      ) : null}

      <div aria-hidden="true" className="absolute inset-0 z-10 bg-black/80" />

      {/* Content */}
      <div className="relative z-20 mx-auto max-w-360 px-4 pb-32 pt-24 md:pt-32 not-prose">
        <div className="grid gap-10 items-start lg:grid-cols-[minmax(0,1fr)_minmax(360px,520px)]">
          <div className="max-w-3xl mx-auto text-center lg:pb-8 lg:text-left">
            {variant === 'home' ? (
              <div>
                <p className="font-script text-2xl font-semibold text-(--brand-cyan) sm:text-4xl">
                  Since 1987, we&apos;ve got you covered.
                </p>
                {licenseLink}
              </div>
            ) : null}

            <h1 className={`${variant === 'home' ? 'my-8' : 'mb-8'} text-3xl sm:text-4xl leading-12 text-blue-50 md:leading-20 md:text-7xl lg:leading-28`}>
              {renderedTitle}
            </h1>
            {description ? (
              <p className="text-lg leading-relaxed text-blue-50 md:text-xl">{description}</p>
            ) : null}
            {variant === 'location' ? licenseLink : null}

            <ReviewSummary tone="inverse" className="mt-6 justify-center lg:justify-start" />

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
              <SmartLink
                className="btn btn-inverse btn-lg sm:btn-xl gap-2 backdrop-blur-xs"
                href="/about-sonshine-roofing"
                title="Learn more about SonShine Roofing"
              >
                Learn More
              </SmartLink>
              <SmartLink
                className="lg:hidden btn btn-brand-blue btn-lg sm:btn-xl gap-2 tracking-wide phone-affordance focus-visible:outline-white"
                href="#lead-form"
                title="Get an estimate from SonShine Roofing"
                data-icon-affordance="down"
              >
                Get an Estimate
                <ArrowDown aria-hidden="true" className="h-4 w-4 sm:h-6 sm:w-6 inline ml-1 icon-affordance" />
              </SmartLink>
              <SmartLink
                className="hidden lg:block btn btn-brand-blue btn-lg sm:btn-xl gap-2 tracking-wide phone-affordance focus-visible:outline-white"
                href="/contact-us"
                title="Contact SonShine Roofing"
                data-icon-affordance="right"
              >
                Contact Us
                <ArrowRight aria-hidden="true" className="h-4 w-4 sm:h-6 sm:w-6 inline ml-1 icon-affordance" />
              </SmartLink>
            </div>
          </div>

          <div id="lead-form" className="mx-auto w-full lg:mx-0 lg:justify-self-end">
            <Suspense fallback={<LeadFormFallback />}>
              <LeadForm restoredSuccess={restoredSuccess} variant="heroEmbedded" />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}
