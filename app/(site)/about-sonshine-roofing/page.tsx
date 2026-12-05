import copyStyles from '@/components/marketing/Copy.module.css';
import Section from '@/components/layout/Section';
import { AboutVideo } from '@/components/marketing/about-page/AboutVideo';
import { listTeamPersons } from '@/lib/content/persons';
import PersonGrid from '@/components/dynamic-content/person/PersonGrid';
import { HoursAndInformation } from '@/components/marketing/about-page/HoursAndInformation';
import {
  ExternalLink,
  ShieldCheck,
  MapPin,
  HardHat,
  Heart,
  Users,
} from 'lucide-react';
import type { Metadata } from 'next';
import ResourcesAside from '@/components/global-nav/static-pages/ResourcesAside';
import { getSiteSettings, getWebsitePageMetadata } from '@/lib/content/directus-site';
import { JsonLd } from '@/lib/seo/json-ld';
import { breadcrumbSchema, webPageSchema } from '@/lib/seo/schema';
import { getServicePageConfig } from '@/lib/seo/service-pages';
import { SITE_ORIGIN } from '@/lib/seo/site';
import StaticImage from '@/components/media/StaticImage';
import Hero from '@/components/ui/Hero';
import SmartLink from '@/components/utils/SmartLink';

const SERVICE_PATH = '/about-sonshine-roofing';
const SERVICE_CONFIG = getServicePageConfig(SERVICE_PATH);

export async function generateMetadata(): Promise<Metadata> {
  const config = SERVICE_CONFIG;

  if (!config) {
    return getWebsitePageMetadata({
      title: 'About SonShine Roofing',
      description: 'Learn about the SonShine Roofing team.',
      path: SERVICE_PATH,
    });
  }

  return getWebsitePageMetadata({
    title: config.title,
    description: config.description,
    path: SERVICE_PATH,
    image: config.image,
  });
}

export default async function Page() {
  const [people, settings] = await Promise.all([listTeamPersons(), getSiteSettings()]);
  const origin = SITE_ORIGIN;
  const config = SERVICE_CONFIG;

  const breadcrumbsConfig = config?.breadcrumbs ?? [
    { name: 'Home', path: '/' },
    { name: 'About SonShine Roofing', path: SERVICE_PATH },
  ];

  const webPageLd = webPageSchema({
    name: config?.title ?? 'About SonShine Roofing',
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

  return (
    <>
      <Hero
        typography="marketing"
        title="About Us"
        subtitle="Family-owned roofing company based in Sarasota, Florida, serving Sarasota, Manatee, and Charlotte County residents with 39+ years of experience."
        justifyStart
        imageSrc="static:sonshine-roofing-team-and-work-trucks"
        badges={[
          { icon: ShieldCheck, label: 'Licensed & Insured' },
          { icon: MapPin, label: 'Local & Family-owned' },
          { icon: HardHat, label: '39+ Years of Experience' },
          { icon: Heart, label: 'Faith-based Values' },
          { icon: Users, label: 'Community Sponsor' },
        ]}
      >
        <div className="not-prose mt-2 mb-4 flex flex-wrap items-center gap-2">
          {settings?.licenseNumber && settings.licenseUrl ? (
            <SmartLink
              href={settings.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-brand-blue btn-md inline-flex items-center"
            >
              <span>Lic. #{settings.licenseNumber}</span>
              <ExternalLink className="ml-1 inline h-3 w-3" aria-hidden="true" />
            </SmartLink>
          ) : null}
        </div>
      </Hero>

      <Section>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] items-start max-w-full">
          <div className="min-w-0">
            {/* JSON-LD: Breadcrumbs + WebPage */}
            <JsonLd data={breadcrumbsLd} />
            <JsonLd data={webPageLd} />

            <section className={`${copyStyles.flow} ${copyStyles.aboutSection}`}>
              <h2>What We Do</h2>
              <p>
                We specialize in residential roofing services, including{' '}
                roof repair, roof replacement,{' '}
                roof inspections, and our Roof Care Club, which is
                our preventative maintenance program uniquely designed for Sarasota-area homeowners.
                We work with a wide variety of materials, including{' '}
                asphalt shingles, metal panels,{' '}
                concrete tiles, and even some flat roofs.
              </p>
              <div className={copyStyles.media}><AboutVideo /></div>
              <p>
                We&rsquo;ve learned that superior customer service and{' '}
                honesty with clients are the most reliable ways to stay in business
                long term. The majority of our work is based on referrals and word-of-mouth, which
                we are very proud of, and you&apos;ll quickly see why that&apos;s the case.
              </p>
              <p>
                By the way, when you ask us to inspect your roof, we&rsquo;ll tell you the{' '}
                flat-out honest truth&mdash;period. Many of the other guys will
                prioritize their big-ticket customers during storm season, leaving budget-conscious
                and savvy homeowners out to dry. Not us. We always give our expert recommendation
                based on our 39+ years of professional experience in the Sarasota
                area, and <strong>we will NEVER sell you something you don&apos;t need.</strong>
              </p>
            </section>

            <section className={`${copyStyles.flow} ${copyStyles.aboutSection}`}>
              <h2>Local &amp; <span className={copyStyles.highlight}>Family-Owned</span></h2>
              <p>
                Unlike storm-chasing contractors, SonShine Roofing is rooted in the Sarasota
                community. Since we are keenly attuned to unpredictable nature of hurricane season,
                we focus on quality over &lsquo;quick fixes,&rsquo; offering
                durable roofing solutions backed by in-house crews, exclusive manufacturer
                warranties and our own 25-year Leak Free Guarantee.
              </p>
              <div className={`${copyStyles.media} flex items-center justify-self-center`}>
                <StaticImage
                  src="static:sonshine-roofing-team-and-work-trucks"
                  title="SonShine Roofing Team"
                  width={800}
                  height={225}
                  className="rounded-xl"
                />
              </div>
              <p>
                When you choose SonShine Roofing, you are showing that you value honesty, reliable
                service, and unbeatable quality. We trust that you&rsquo;ll make{' '}
                the right choice.
              </p>
            </section>

            <HoursAndInformation />
          </div>

          <ResourcesAside activePath={SERVICE_PATH} />
        </div>
      </Section>

      <Section>
        <h2 id="meet-our-team" className={`${copyStyles.heading} text-center mb-4 md:mb-5 meet-our-team`}>
          Meet Our Team
        </h2>
        <div className="gradient-divider my-4" />
        <PersonGrid people={people} />
      </Section>
    </>
  );
}

export const revalidate = false;

export const dynamic = 'force-static';
