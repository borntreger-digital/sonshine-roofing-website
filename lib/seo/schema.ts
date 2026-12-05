import { ensureAbsoluteUrl, SITE_ORIGIN } from './site';
import {
  DEFAULT_REVIEW_PLATFORM,
  getReviewPlatformMeta,
  type ReviewPlatform,
} from '@/lib/reviews/platforms';
import { faqHtmlToPlainText } from '@/lib/content/directus-faq-html';

type MaybeString = string | null | undefined;

const SCHEMA_CONTEXT = 'https://schema.org';

type SchemaInit = Record<string, unknown>;

function applyContext<T extends SchemaInit>(schema: T, includeContext: boolean) {
  if (!includeContext) return schema;
  return { '@context': SCHEMA_CONTEXT, ...schema };
}

function compact<T>(value: T | null | undefined): value is T {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

function uniqueStrings(values: MaybeString[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    if (!value) continue;
    const trimmed = value.trim();
    if (!trimmed) continue;
    const normalized = trimmed.toLowerCase().startsWith('http') ? trimFragment(trimmed) : trimmed;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(trimmed);
  }
  return out;
}

function trimFragment(value: string): string {
  return value.replace(/#.*$/, '');
}

const DEFAULT_BUSINESS_NAME = 'SonShine Roofing';
const DEFAULT_BUSINESS_TYPE = 'RoofingContractor';
const DEFAULT_BEST_RATING = 5;
const DEFAULT_WORST_RATING = 1;

const trimOrNull = (value: string | null | undefined): string | null => {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const toIsoDateString = (value?: string | null): string | null => {
  const trimmed = trimOrNull(value ?? null);
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
};

export type FaqSchemaItem = {
  question: string;
  answerHtml: string;
  url?: string;
};

export type FaqSchemaOptions = {
  origin?: string;
  url?: string;
  withContext?: boolean;
};

export function faqSchema(
  items: FaqSchemaItem[],
  { origin = SITE_ORIGIN, url, withContext = true }: FaqSchemaOptions = {},
) {
  const mainEntity = items.map((item) => {
    const answerText = faqHtmlToPlainText(item.answerHtml);
    const entity: SchemaInit = {
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: answerText },
    };
    if (item.url) entity.url = ensureAbsoluteUrl(item.url, origin);
    return entity;
  });

  const schema: SchemaInit = {
    '@type': 'FAQPage',
    mainEntity,
  };

  if (url) schema.url = ensureAbsoluteUrl(url, origin);

  return applyContext(schema, withContext);
}

export type BreadcrumbSchemaItem = {
  name: string;
  item: string;
};

export type BreadcrumbSchemaOptions = {
  origin?: string;
  withContext?: boolean;
};

export function breadcrumbSchema(
  breadcrumbs: BreadcrumbSchemaItem[],
  { origin = SITE_ORIGIN, withContext = true }: BreadcrumbSchemaOptions = {},
) {
  const itemListElement = breadcrumbs.map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: ensureAbsoluteUrl(crumb.item, origin),
  }));

  const schema: SchemaInit = {
    '@type': 'BreadcrumbList',
    itemListElement,
  };

  return applyContext(schema, withContext);
}

export type WebPageSchemaInput = {
  name: string;
  description?: string;
  url: string;
  origin?: string;
  primaryImage?: string;
  isPartOf?: SchemaInit;
  withContext?: boolean;
};

export function webPageSchema({
  name,
  description,
  url,
  origin = SITE_ORIGIN,
  primaryImage,
  isPartOf,
  withContext = true,
}: WebPageSchemaInput) {
  const schema: SchemaInit = {
    '@type': 'WebPage',
    name,
    url: ensureAbsoluteUrl(url, origin),
  };

  if (description) schema.description = description;
  if (primaryImage)
    schema.primaryImageOfPage = {
      '@type': 'ImageObject',
      url: ensureAbsoluteUrl(primaryImage, origin),
    };
  if (isPartOf) schema.isPartOf = isPartOf;

  return applyContext(schema, withContext);
}

export type CollectionPageSchemaInput = WebPageSchemaInput & {
  itemList?: SchemaInit;
};

export function collectionPageSchema({ itemList, ...rest }: CollectionPageSchemaInput) {
  const base = webPageSchema(rest);

  if (Array.isArray(base['@type'])) {
    base['@type'] = Array.from(new Set(['CollectionPage', ...base['@type']]));
  } else if (base['@type']) {
    base['@type'] = ['WebPage', 'CollectionPage'];
  }

  if (itemList && compact(itemList)) {
    base.hasPart = itemList;
  }

  return base;
}

export type HowToStep = {
  name: string;
  text?: string;
};

export type HowToSectionInput = {
  name: string;
  steps: HowToStep[];
};

export type HowToSchemaInput = {
  name: string;
  description?: string;
  steps?: HowToStep[];
  sections?: HowToSectionInput[];
  url?: string;
  origin?: string;
  withContext?: boolean;
};

export function howToSchema({
  name,
  description,
  steps,
  sections,
  url,
  origin = SITE_ORIGIN,
  withContext = true,
}: HowToSchemaInput) {
  const schema: SchemaInit = {
    '@type': 'HowTo',
    name,
  };

  const sectionEntities =
    sections?.map((section) => ({
      '@type': 'HowToSection',
      name: section.name,
      itemListElement: section.steps.map((step) => ({
        '@type': 'HowToStep',
        name: step.name,
        ...(step.text ? { text: step.text } : {}),
      })),
    })) ?? [];

  const stepEntities =
    steps?.map((step) => ({
      '@type': 'HowToStep',
      name: step.name,
      ...(step.text ? { text: step.text } : {}),
    })) ?? [];

  if (sectionEntities.length) {
    schema.step = sectionEntities;
  } else if (stepEntities.length) {
    schema.step = stepEntities;
  }

  if (description) schema.description = description;
  if (url) schema.url = ensureAbsoluteUrl(url, origin);

  return applyContext(schema, withContext);
}

export type ServiceSchemaInput = {
  name: string;
  description?: string;
  url: string;
  image?: string | SchemaInit | Array<string | SchemaInit>;
  serviceType?: string;
  areaServed?: string[];
  material?: string[];
  about?: string[];
  provider?: SchemaInit | string;
  subjectOf?: SchemaInit | SchemaInit[];
  offers?: SchemaInit[];
  id?: string;
  origin?: string;
  withContext?: boolean;
  additionalProperties?: SchemaInit;
};

export function serviceSchema({
  name,
  description,
  url,
  image,
  serviceType,
  areaServed,
  material,
  about,
  provider,
  subjectOf,
  offers,
  id,
  origin = SITE_ORIGIN,
  withContext = true,
  additionalProperties,
}: ServiceSchemaInput) {
  const schema: SchemaInit = {
    '@type': 'Service',
    name,
    url: ensureAbsoluteUrl(url, origin),
  };

  if (description) schema.description = description;
  if (id) schema['@id'] = ensureAbsoluteUrl(id, origin);

  const normalizeImage = (value: string | SchemaInit | null | undefined) => {
    if (!value) return null;
    if (typeof value === 'string') return ensureAbsoluteUrl(value, origin);
    return value;
  };

  if (Array.isArray(image)) {
    const images = image.map((value) => normalizeImage(value)).filter(compact);
    if (images.length) schema.image = images;
  } else {
    const normalized = normalizeImage(image);
    if (normalized) schema.image = normalized;
  }

  if (serviceType) schema.serviceType = serviceType;
  if (material?.length) schema.material = material;
  if (about?.length) schema.about = about;
  if (areaServed?.length) {
    schema.areaServed = areaServed.map((name) => ({
      '@type': 'AdministrativeArea',
      name,
    }));
  }

  const resolvedProvider: SchemaInit =
    typeof provider === 'string'
      ? { '@id': ensureAbsoluteUrl(provider, origin) }
      : (provider ?? {
          '@type': DEFAULT_BUSINESS_TYPE,
          name: DEFAULT_BUSINESS_NAME,
          url: origin,
        });
  schema.provider = resolvedProvider;

  if (subjectOf) schema.subjectOf = subjectOf;
  if (offers?.length) schema.hasOfferCatalog = { '@type': 'OfferCatalog', itemListElement: offers };
  if (additionalProperties) {
    Object.assign(schema, additionalProperties);
  }

  return applyContext(schema, withContext);
}

export type BlogPostingSchemaInput = {
  headline: string;
  description?: string;
  url: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  author?: SchemaInit;
  publisher?: SchemaInit;
  origin?: string;
  withContext?: boolean;
};

export function blogPostingSchema({
  headline,
  description,
  url,
  image,
  datePublished,
  dateModified,
  author,
  publisher,
  origin = SITE_ORIGIN,
  withContext = true,
}: BlogPostingSchemaInput) {
  const schema: SchemaInit = {
    '@type': 'BlogPosting',
    headline,
    url: ensureAbsoluteUrl(url, origin),
  };

  if (description) schema.description = description;
  if (image) schema.image = ensureAbsoluteUrl(image, origin);
  if (datePublished) schema.datePublished = datePublished;
  if (dateModified) schema.dateModified = dateModified;
  if (author) schema.author = author;
  if (publisher) schema.publisher = publisher;

  return applyContext(schema, withContext);
}

export type VideoObjectSchemaInput = {
  name?: string | null;
  description?: string | null;
  canonicalUrl?: string | null;
  contentUrl?: string | null;
  embedUrl?: string | null;
  uploadDate?: string | null;
  thumbnailUrls?: MaybeString[];
  origin?: string;
  withContext?: boolean;
  publisherName?: string;
  potentialAction?: SchemaInit;
  isFamilyFriendly?: boolean;
};

export function videoObjectSchema({
  name,
  description,
  canonicalUrl,
  contentUrl,
  embedUrl,
  uploadDate,
  thumbnailUrls = [],
  origin = SITE_ORIGIN,
  withContext = true,
  publisherName = 'SonShine Roofing',
  potentialAction,
  isFamilyFriendly,
}: VideoObjectSchemaInput) {
  const schema: SchemaInit = {
    '@type': 'VideoObject',
  };

  if (name) schema.name = name.trim();
  if (description) schema.description = description.trim();
  if (canonicalUrl) schema.url = ensureAbsoluteUrl(canonicalUrl, origin);
  if (contentUrl) schema.contentUrl = contentUrl;
  if (embedUrl) schema.embedUrl = embedUrl;
  if (isFamilyFriendly !== undefined) schema.isFamilyFriendly = isFamilyFriendly;

  const uniqueThumbnails = uniqueStrings(thumbnailUrls);
  if (uniqueThumbnails.length) schema.thumbnailUrl = uniqueThumbnails;

  if (uploadDate && !Number.isNaN(Date.parse(uploadDate))) {
    schema.uploadDate = new Date(uploadDate).toISOString();
  }

  if (publisherName) {
    schema.publisher = {
      '@type': 'Organization',
      name: publisherName,
    };
  }

  if (potentialAction) schema.potentialAction = potentialAction;

  return applyContext(schema, withContext);
}

export type DefinedTermSchemaInput = {
  name: string;
  description?: string;
  url: string;
  inDefinedTermSet?: string;
  origin?: string;
  withContext?: boolean;
};

export function definedTermSchema({
  name,
  description,
  url,
  inDefinedTermSet,
  origin = SITE_ORIGIN,
  withContext = true,
}: DefinedTermSchemaInput) {
  const schema: SchemaInit = {
    '@type': 'DefinedTerm',
    name,
    url: ensureAbsoluteUrl(url, origin),
  };

  if (description) schema.description = description;
  if (inDefinedTermSet) {
    schema.inDefinedTermSet = ensureAbsoluteUrl(inDefinedTermSet, origin);
  }

  return applyContext(schema, withContext);
}

export type PersonSchemaInput = {
  name: string;
  url: string;
  description?: string;
  image?: string;
  jobTitle?: string;
  worksFor?: SchemaInit | string;
  sameAs?: string[];
  origin?: string;
  withContext?: boolean;
};

export function personSchema({
  name,
  url,
  description,
  image,
  jobTitle,
  worksFor,
  sameAs,
  origin = SITE_ORIGIN,
  withContext = true,
}: PersonSchemaInput) {
  const schema: SchemaInit = {
    '@type': 'Person',
    name,
    url: ensureAbsoluteUrl(url, origin),
  };

  if (description) schema.description = description;
  if (image) schema.image = ensureAbsoluteUrl(image, origin);
  if (jobTitle) schema.jobTitle = jobTitle;
  if (worksFor) {
    schema.worksFor =
      typeof worksFor === 'string' ? { '@id': ensureAbsoluteUrl(worksFor, origin) } : worksFor;
  }
  if (sameAs?.length) schema.sameAs = sameAs;

  return applyContext(schema, withContext);
}

export type OfferSchemaInput = {
  name: string;
  description?: string;
  url: string;
  price?: string | number;
  priceCurrency?: string;
  availability?: string;
  validFrom?: string;
  validThrough?: string | null;
  seller?: SchemaInit | string;
  itemOffered?: SchemaInit | string;
  origin?: string;
  withContext?: boolean;
};

export function offerSchema({
  name,
  description,
  url,
  price,
  priceCurrency,
  availability,
  validFrom,
  validThrough,
  seller,
  itemOffered,
  origin = SITE_ORIGIN,
  withContext = true,
}: OfferSchemaInput) {
  const schema: SchemaInit = {
    '@type': 'Offer',
    name,
    url: ensureAbsoluteUrl(url, origin),
  };

  if (description) schema.description = description;
  if (price !== undefined && price !== null) schema.price = price;
  if (priceCurrency) schema.priceCurrency = priceCurrency;
  if (availability) schema.availability = availability;
  if (validFrom) schema.validFrom = validFrom;
  if (validThrough) schema.validThrough = validThrough;
  if (seller) {
    schema.seller =
      typeof seller === 'string' ? { '@id': ensureAbsoluteUrl(seller, origin) } : seller;
  }
  if (itemOffered) {
    schema.itemOffered =
      typeof itemOffered === 'string'
        ? { '@id': ensureAbsoluteUrl(itemOffered, origin) }
        : itemOffered;
  }

  return applyContext(schema, withContext);
}

export type ProjectReviewSchemaInput = {
  testimonial: {
    customerName?: string;
    customerReview: string;
    reviewUrl?: string;
    reviewDate?: string;
    reviewPlatform?: ReviewPlatform;
  };
  projectName: string;
  projectUrl: string;
  projectImage?: string | null;
  origin?: string;
  withContext?: boolean;
};

export function projectReviewSchema({
  testimonial,
  projectName,
  projectUrl,
  projectImage,
  origin = SITE_ORIGIN,
  withContext = true,
}: ProjectReviewSchemaInput) {
  const reviewBody = trimOrNull(testimonial.customerReview);
  if (!reviewBody) return null;

  const authorName = trimOrNull(testimonial.customerName) || 'SonShine Roofing Homeowner';
  const canonicalProjectUrl = ensureAbsoluteUrl(projectUrl, origin);
  const reviewUrl = testimonial.reviewUrl
    ? ensureAbsoluteUrl(testimonial.reviewUrl, origin)
    : canonicalProjectUrl;

  const itemReviewed: SchemaInit = {
    '@type': 'LocalBusiness',
    name: projectName,
    url: canonicalProjectUrl,
    provider: {
      '@type': DEFAULT_BUSINESS_TYPE,
      name: DEFAULT_BUSINESS_NAME,
      url: origin,
    },
    serviceType: 'Roof Replacement',
  };

  if (projectImage) {
    itemReviewed.image = ensureAbsoluteUrl(projectImage, origin);
  }

  const resolvedPlatform = testimonial.reviewPlatform ?? DEFAULT_REVIEW_PLATFORM;
  const platformMeta = getReviewPlatformMeta(resolvedPlatform);
  const reviewIsExternal = Boolean(testimonial.reviewUrl);

  const publisher: SchemaInit = reviewIsExternal
    ? {
        '@type': 'Organization',
        name: platformMeta.publisherName,
        url: platformMeta.publisherUrl,
        sameAs: [reviewUrl],
      }
    : {
        '@type': 'Organization',
        name: DEFAULT_BUSINESS_NAME,
        url: origin,
      };

  const schema: SchemaInit = {
    '@type': 'Review',
    url: reviewUrl,
    reviewBody,
    author: {
      '@type': 'Person',
      name: authorName,
    },
    itemReviewed,
    publisher,
    reviewRating: {
      '@type': 'Rating',
      ratingValue: DEFAULT_BEST_RATING,
      bestRating: DEFAULT_BEST_RATING,
      worstRating: DEFAULT_WORST_RATING,
    },
  };

  const isoDate = toIsoDateString(testimonial.reviewDate);
  if (isoDate) schema.datePublished = isoDate;

  return applyContext(schema, withContext);
}
