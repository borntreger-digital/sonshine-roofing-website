/** Directus special-offer values are whole, nonnegative USD amounts; zero is valid. */
export function normalizeSpecialOfferConversionValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;
}
