import type { Metadata } from "next";
import { Calculator, Home, ShieldCheck, Zap } from "lucide-react";
import FaqInlineList from "@/components/dynamic-content/faq/FaqInlineList";
import ResourcesAside from "@/components/global-nav/static-pages/ResourcesAside";
import Section from "@/components/layout/Section";
import YouMayAlsoLike from "@/components/engagement/YouMayAlsoLike";
import QuickQuoteWebForm from "@/components/lead-capture/quickquote/QuickQuoteWebForm";
import Hero from "@/components/ui/Hero";
import { JsonLd } from "@/lib/seo/json-ld";
import { getWebsitePageMetadata } from "@/lib/content/directus-site";
import { breadcrumbSchema, webPageSchema } from "@/lib/seo/schema";
import { SITE_ORIGIN } from "@/lib/seo/site";
import { listRelatedPosts } from "@/lib/content/blog";
import { listFaqs } from "@/lib/content/directus-faqs";

export const revalidate = false;

const PAGE_PATH = "/instant-quote";
const PAGE_TITLE = "60-sec Roof Quote | SonShine Roofing";
const PAGE_DESCRIPTION =
  "Get a 60-sec roof replacement quote from SonShine Roofing using QuickQuote satellite measurements.";

const HERO_BG_IMAGE_URL = "https://directus.borntregerdigital.com/assets/28e09e98-22a5-4db6-b4f8-f1f1c99926d1";

export async function generateMetadata(): Promise<Metadata> {
  return getWebsitePageMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: PAGE_PATH,
    image: { url: "/og-default.png?v=20260818", width: 1200, height: 630 },
  });
}

export default async function InstantQuotePage() {
  const [pool, faqs] = await Promise.all([
    listRelatedPosts().catch(() => []),
    listFaqs({ pagePath: PAGE_PATH, limit: 8 }).catch(() => []),
  ]);

  const origin = SITE_ORIGIN;
  const webPageLd = webPageSchema({
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_PATH,
    origin,
    primaryImage: "/og-default.png?v=20260818",
    isPartOf: { "@type": "WebSite", name: "SonShine Roofing", url: origin },
  });
  const breadcrumbsLd = breadcrumbSchema(
    [
      { name: "Home", item: "/" },
      { name: "60-sec Roof Quote", item: PAGE_PATH },
    ],
    { origin },
  );

  return (
    <>
      <Hero
        title="QuickQuote"
        subtitle="Use our QuickQuote tool to get a quick ballpark roof replacement estimate without the wait."
        justifyStart={true}
        badges={[
          { icon: Zap, label: "Fast & Free" },
          { icon: Calculator, label: "Satellite Measurements" },
          { icon: Home, label: "Residential Roofing" },
          { icon: ShieldCheck, label: "Quick Follow-up" },
        ]}
      imageSrc={HERO_BG_IMAGE_URL}
      />

      <Section>
        <JsonLd data={webPageLd} />
        <JsonLd data={breadcrumbsLd} />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] overflow-visible items-start">
          <div className="min-w-0">
            <QuickQuoteWebForm />
          </div>

          <ResourcesAside activePath={PAGE_PATH} />
        </div>

        <div data-toc-exclude>
          <YouMayAlsoLike
            posts={pool}
            heading="Learn More Before Your Roofing Estimate"
          />
        </div>

        <FaqInlineList
          heading="Roofing FAQs"
          pagePath={PAGE_PATH}
          limit={8}
          initialItems={faqs}
          seeMoreHref="/faq"
        />
      </Section>
    </>
  );
}

export const dynamic = 'force-static';
