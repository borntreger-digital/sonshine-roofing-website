import manifest from "./font-assets.json";

// Explicit resource hints avoid vinext's process-wide local-font preload list.
// The generator also writes app/fonts.css with these exact immutable URLs.
export const FONT_URLS = {
  inter: manifest.assets.inter.url,
  candaraBold: manifest.assets.candaraBoldLatin.url,
  candaraRegular: manifest.assets.candaraRegularLatin.url,
} as const;
