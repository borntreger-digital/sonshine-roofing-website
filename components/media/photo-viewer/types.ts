import type { PublicImage } from '@/lib/content/public-image';

/** An occurrence in one gallery. Repeated URLs retain separate IDs. */
export type PhotoItem = {
  id: string;
  url: string;
  altText: string;
  width?: number | null;
  height?: number | null;
} & ({ rendering: 'native' } | { rendering: 'managed'; staticMedia?: PublicImage });
