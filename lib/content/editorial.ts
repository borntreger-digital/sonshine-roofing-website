import 'server-only';
import { deploymentBundle } from './deployment-snapshot.mjs';
import type {
  NormalizedBlogPost,
  Person,
  GlossaryTerm,
  DirectusSponsorFeature,
  SpecialOffer,
  LegalCopy,
  ReviewsCarouselSettings,
} from './editorial-types';
import type { TermLite } from './content-types';
import type { WebsitePage } from './directus-site';
import type { Review } from '@/components/reviews-widget/types';

export type EditorialSnapshot = {
  assetOrigin: string;
  version: 1;
  clientSlug: string;
  posts: NormalizedBlogPost[];
  topics: TermLite[];
  persons: Person[];
  glossary: GlossaryTerm[];
  websitePages: WebsitePage[];
  sponsors: DirectusSponsorFeature[];
  offers: SpecialOffer[];
  legalCopy: LegalCopy;
  reviews: Review[];
  reviewsCarousel: ReviewsCarouselSettings;
};

export function deployedEditorial(): EditorialSnapshot {
  return deploymentBundle().snapshots['editorial.json'] as EditorialSnapshot;
}

/** Public asset base from the same sealed bundle as the rendered article. */
export function editorialAssetOrigin(): string {
  return deployedEditorial().assetOrigin;
}
