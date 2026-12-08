import copyStyles from '@/components/marketing/Copy.module.css';
import Section from '@/components/layout/Section';
import StaticImage from '@/components/media/StaticImage';
import SmartLink from '@/components/utils/SmartLink';
import { listRelatedPosts } from '@/lib/content/blog';
import { listFaqs } from '@/lib/content/directus-faqs';
import FaqInlineList from '@/components/dynamic-content/faq/FaqInlineList';
import YouMayAlsoLike from '@/components/engagement/YouMayAlsoLike';
import TipTopRoofCheckup, { ROOF_CHECKUP_SECTIONS } from '@/components/marketing/service-pages/TipTopRoofCheckup';
import type { Metadata } from 'next';
import ServicesAside from '@/components/global-nav/static-pages/ServicesAside';
import { getServiceMetadata, getSiteSettings } from '@/lib/content/directus-site';
import { JsonLd } from '@/lib/seo/json-ld';
import { breadcrumbSchema, howToSchema, serviceSchema, webPageSchema } from '@/lib/seo/schema';
import { getServicePageConfig } from '@/lib/seo/service-pages';
import { SITE_ORIGIN } from '@/lib/seo/site';
import Hero from '@/components/ui/Hero';
import { HelpCircle, ArrowDown, InfoIcon, ArrowUpRight } from 'lucide-react';
import { Suspense } from 'react';
import ContactLeadForm from '@/components/lead-capture/lead-form/ContactLeadForm';
import { getPersonProfileImage } from '@/lib/content/persons';

const SERVICE_PATH = '/roof-inspection';
const SERVICE_CONFIG = getServicePageConfig(SERVICE_PATH);

export async function generateMetadata(): Promise<Metadata> {
  const config = SERVICE_CONFIG;

  if (!config) {
    return getServiceMetadata({
      slug: SERVICE_PATH.slice(1),
      title: 'Residential Roof Inspection | SonShine Roofing',
      description:
        'Roof inspections with ZERO hassle | Fast, Friendly, Professional | Call Us Today!',
      path: SERVICE_PATH,
    });
  }

  return getServiceMetadata({
    slug: SERVICE_PATH.slice(1),
    title: config.title,
    description: config.description,
    path: SERVICE_PATH,
    image: config.image,
  });
}

export default async function Page() {
  const [pool, faqs, nathanImage, settings] = await Promise.all([
    listRelatedPosts({ categorySlugs: ['roof-inspection'] }),
    listFaqs({ serviceSlug: 'roof-inspection', limit: 8 }).catch(() => []),
    getPersonProfileImage('nathan-borntreger'),
    getSiteSettings(),
  ]);

  const origin = SITE_ORIGIN;
  const config = SERVICE_CONFIG;
  const breadcrumbsConfig = config?.breadcrumbs ?? [
    { name: 'Home', path: '/' },
    { name: 'Roof Inspection', path: SERVICE_PATH },
  ];

  const webPageLd = webPageSchema({
    name: config?.title ?? 'Roof Inspection',
    description: config?.description,
    url: SERVICE_PATH,
    origin,
    primaryImage: config?.image?.url ?? '/og-default.png?v=20260818',
    isPartOf: { '@type': 'WebSite', name: 'SonShine Roofing', url: origin },
  });

  const breadcrumbsLd = breadcrumbSchema(
    breadcrumbsConfig.map((crumb) => ({
      name: crumb.name,
      item: crumb.path,
    })),
    { origin },
  );

  const howToLd = howToSchema({
    name: 'Tip Top Roof Check‑up',
    description: 'What we inspect during a roof check‑up to catch issues early and extend roof life.',
    sections: ROOF_CHECKUP_SECTIONS.map(({ title, items }) => ({
      name: title,
      steps: items.map(({ label, why }) => ({ name: label, text: why })),
    })),
    url: SERVICE_PATH,
    origin,
  });

  const serviceLd = serviceSchema({
    name: 'Tip Top Roof Check‑up',
    description: 'An in‑depth multi‑point inspection covering interior, attic, and exterior roof systems.',
    url: SERVICE_PATH,
    origin,
    provider: `${origin}/#roofingcontractor`,
    areaServed: [
      'Sarasota County, FL',
      'Manatee County, FL',
      'Charlotte County, FL',
    ],
    serviceType: 'Roof Inspection',
    id: `${origin}/#roof-checkup`,
  });

  return (
    <>
      <Hero
        typography="marketing"
        title="Roof Inspection"
        subtitle="Our 18-point 'Tip Top Roof Check-up' serves homeowners in Sarasota, Florida, and surrounding areas. It goes beyond a typical roof inspection. We understand the challenges homeowners face when dealing with insurance claims, hurricane season, and that dreaded AC bill. Whether you need to find hidden damage, gather documentation for real estate / insurance purposes, or just want some peace of mind next hurricane season, give us a call and we'll get you on the schedule."
        imageSrc="static:workers-on-tile-roof"
        justifyStart
      />
      <Section>
        <div className="grid gap-4 px-2 lg:grid-cols-[minmax(0,1fr)_320px] overflow-visible items-start">
          <div id="article-root" className={`${copyStyles.flow} prose min-w-0 max-lg:max-w-none`}>
            {/* JSON-LD: WebPage, BreadcrumbList, HowTo and Service */}
            <JsonLd data={webPageLd} />
            <JsonLd data={breadcrumbsLd} />
            <JsonLd data={howToLd} />
            <JsonLd data={serviceLd} />

            <header id="tip-top-roof-checkup" className={copyStyles.flow}>
              <h2 className={copyStyles.firstHeading}>
                Tip Top <span className="text-(--brand-blue)">Roof Check-up</span>
              </h2>
              <p>
                Small issues are easier to handle when you find them early. See what we check,
                from the roof above you to the rooms below.
              </p>
            </header>

            <aside
              aria-label="Roof check-up price"
              className="not-prose mt-6 flex flex-col gap-5 rounded-xl border border-orange-200 border-l-4 border-l-(--brand-orange) bg-orange-50 p-5 xl:flex-row xl:items-center xl:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="m-0 flex items-baseline gap-3 whitespace-nowrap font-display text-[2.6875rem] leading-tight font-bold tracking-tight text-(--brand-blue)">
                    <span className="sr-only">Regular price </span>
                    <del className="font-sans text-lg font-normal tracking-normal text-slate-500">$250</del>
                    <span className="sr-only">Discounted price </span>
                    <span>$209.00</span>
                  </p>
                  <span className="rounded-md bg-orange-100 px-2 py-1 text-xs font-semibold text-amber-900">
                    Save $41
                  </span>
                </div>
                <p className="m-0 mt-1.5 text-sm text-slate-600">
                  Your 18-point inspection and written summary of findings.
                </p>
              </div>
              <SmartLink
                href="#book-an-appointment"
                className="btn btn-brand-blue btn-md shrink-0"
                data-icon-affordance="down"
              >
                Book Roof Inspection
                <ArrowDown className="icon-affordance h-4 w-4" aria-hidden="true" />
              </SmartLink>
            </aside>

            <div
              className="mt-6"
              role="note"
              aria-label="Advisory"
            >
              <strong className="text-lg">
                Want it free instead?
              </strong>
              <div className="m-0 text-slate-700">
                <span className="text-slate-600">
                  Give us a call at{' '}
                  <SmartLink href={settings?.phoneHref ?? '/contact-us'}>{settings?.phone ?? 'our office'}</SmartLink>{' '}
                  and mention you would like to join the{' '}
                  <SmartLink href="/roof-maintenance" className="text-(--brand-blue)">
                    Roof Care Club
                    <ArrowUpRight className="h-4 w-4 inline ml-1" />
                  </SmartLink>
                </span>
              </div>
            </div>

            <div id="how-it-works" className={`${copyStyles.flow} ${copyStyles.section}`}>
              <h3 className={copyStyles.firstHeading}>
                <InfoIcon className="heading-icon inline mr-2 text-(--brand-blue)" aria-hidden="true" />
                <span>How It Works</span>
              </h3>
              <ol>
                <li>You schedule a Tip Top Roof Check-up <SmartLink href="#book-an-appointment">online</SmartLink> or by <SmartLink href="/contact-us">contacting our office</SmartLink>.</li>
                <li>We reach out to the provided phone/email to confirm date/time.</li>
                <li>A Certified Roofing Specialist performs the roof inspection on the agreed-upon date and time.</li>
                <li>You receive a written summary of findings, photos where helpful, and a clear plan to
                  extend the life of your roof.</li>
              </ol>
            </div>

            <div className="bg-slate-200 h-px my-8" />

            <Suspense fallback={null}>
              <ContactLeadForm
                project={{ mode: 'fixed', value: 'maintenance' }}
                sourcePage="/roof-inspection"
                title="Book a Roof Inspection"
                titleHighlight="Roof Inspection"
              />
            </Suspense>

            <TipTopRoofCheckup />

            <div className={`${copyStyles.section} not-prose flex flex-row justify-between`}>
              <h2 className={`${copyStyles.heading} mb-4 md:mb-5`}>
                <HelpCircle
                  className="heading-icon text-(--brand-blue) inline mr-2"
                  aria-hidden="true"
                />
                Why do I need a roof inspection?
              </h2>
            </div>
            <div className={`${copyStyles.flow} prose max-lg:max-w-none`}>
              <p>
                A roof can protect your home for 20 years, but only if someone is paying attention.
              </p>
              <p>
                Small leaks and worn flashing rarely announce themselves. They work quietly. By the
                time water stains appear inside, decking may already be rotting, insulation
                compromised, and framing weakened.
              </p>
              <p>
                A professional inspection catches these issues early (when they’re{' '}
                <strong>inexpensive to fix</strong>). The National Roofing Contractors Association{' '}
                <SmartLink href="https://www.nrca.net">(nrca.net)</SmartLink> recommends two
                inspections per year to prevent premature roof failure.
              </p>
              <figure className="not-prose mt-4">
                <div className="relative aspect-4/3 overflow-hidden rounded-lg">
                  <StaticImage
                    src={nathanImage.url}
                    alt={nathanImage.altText}
                    fill
                    className="object-cover mb-2"
                    sizes="(max-width: 768px) 100vw, 800px"
                    loading="lazy"
                  />
                </div>
                <figcaption className="mt-2 text-sm text-slate-600">
                  <strong>Nathan Borntreger</strong> — Owner of SonShine Roofing • Insured • LIC: #
                  {settings?.licenseNumber ?? 'Licensed Florida contractor'} |{' '}
                  <SmartLink className="text-(--brand-blue)" href="/person/nathan-borntreger">
                    See full bio
                  </SmartLink>
                </figcaption>
              </figure>
              {/* Inline callout (#6) */}
              <div
                className={copyStyles.note}
                role="note"
                aria-label="Important"
              >
                <p className="m-0 italic text-slate-700">
                  &quot;Your roof could be leaking right now and you wouldn’t know it. Some leaks go
                  years before they show up inside the house.&quot;
                </p>
                <div className="text-right">-Nathan Borntreger</div>
              </div>
              <p>
                You can spot obvious damage from the ground. But a trained roofer can safely walk
                the roof, identify hidden entry points, and prioritize repairs before they become
                major problems.
              </p>
              <p>
                That’s why we built the{' '}
                <SmartLink href="/roof-maintenance">Roof Care Club</SmartLink> — a simple,
                consistent maintenance plan designed to maximize the value of your homeowner&rsquo;s
                insurance claims, extend the life of your roof, and protect your home year after
                year.
              </p>
            </div>
            <div className="bg-slate-200 h-px my-8" />
            </div>
            <div className="bg-slate-200 h-px my-8" />
          </div>

          <ServicesAside activePath={SERVICE_PATH} />

        <div data-toc-exclude>
          <YouMayAlsoLike
            posts={pool}
            heading="Learn More About Roof Inspection Services"
          />
        </div>

        {/* FAQs (dynamic) */}
        <FaqInlineList
          heading="Roof Inspection FAQs"
          pagePath="/roof-inspection"
          limit={8}
          initialItems={faqs}
          seeMoreHref="/faq"
        />
      </Section>
    </>
  );
}

export const revalidate = false;

export const dynamic = 'force-static';
