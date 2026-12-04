import 'server-only';
import { deployedEditorial } from './editorial';
import { isSpecialOfferIndexable } from '@/lib/seo/special-offer-indexing';
import type { SpecialOffer } from './editorial-types';
export type { SpecialOffer, SpecialOfferImage } from './editorial-types';

export async function listSpecialOfferSlugs(limit?: number): Promise<string[]> {
  return deployedEditorial()
    .offers.slice(0, limit)
    .map((offer) => offer.slug);
}
export async function getSpecialOfferBySlug(slug: string): Promise<SpecialOffer | null> {
  return deployedEditorial().offers.find((offer) => offer.slug === slug.trim()) ?? null;
}
export async function listSpecialOfferSitemapEntries(): Promise<
  Array<{ uri: string; modified: string | null }>
> {
  return deployedEditorial()
    .offers.filter(isSpecialOfferIndexable)
    .map((offer) => ({ uri: '/special-offers/' + offer.slug, modified: offer.dateUpdated }));
}
