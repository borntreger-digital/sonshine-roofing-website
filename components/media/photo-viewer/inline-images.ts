import type { PhotoItem } from './types';

const IMAGE_EXTENSION = /\.(avif|bmp|gif|ico|jpe?g|jfif|png|svg|tiff?|webp)$/i;
const DIRECTUS_ASSET =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\/[^/]+)?$/i;

function safeUrl(value: string, base: string): URL | null {
  if (!value.trim() || value.trim().startsWith('#')) return null;
  try {
    const url = new URL(value, base);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
      ? url
      : null;
  } catch {
    return null;
  }
}

function imageLink(href: string, source: URL, assetOrigin: string | undefined): URL | null {
  const cms = assetOrigin ? safeUrl(assetOrigin, window.location.href) : null;
  const assetPrefix = cms ? `${cms.pathname.replace(/\/$/, '')}/assets/` : '';
  const url = safeUrl(href, cms && href.startsWith(assetPrefix) ? cms.href : window.location.href);
  if (!url) return null;
  if (url.href === source.href || IMAGE_EXTENSION.test(url.pathname)) return url;
  if (
    cms &&
    url.origin === cms.origin &&
    url.pathname.startsWith(assetPrefix) &&
    DIRECTUS_ASSET.test(url.pathname.slice(assetPrefix.length))
  )
    return url;
  return null;
}

export function refreshInlinePhoto(photo: PhotoItem, node: HTMLImageElement): PhotoItem {
  if (node.closest('a')) return photo;
  const url = safeUrl(node.currentSrc || node.getAttribute('src') || '', window.location.href);
  return url ? { ...photo, url: url.href } : photo;
}

/** Called only for img nodes captured from the imported article before enhancement. */
export function readInlinePhoto(
  node: HTMLImageElement,
  index: number,
  root: HTMLElement,
  assetOrigin?: string,
): PhotoItem | null {
  const source = safeUrl(node.currentSrc || node.getAttribute('src') || '', window.location.href);
  if (!source || !root.contains(node) || node.closest("button, [role='button']")) return null;
  const anchor = node.closest('a');
  let url = source;
  if (anchor) {
    // Mixed-content links retain their single navigation action and accessible name.
    if (
      !root.contains(anchor) ||
      anchor.hasAttribute('download') ||
      anchor.querySelectorAll('img').length !== 1 ||
      anchor.textContent?.trim()
    )
      return null;
    const linked = imageLink(anchor.getAttribute('href') || '', source, assetOrigin);
    if (!linked) return null;
    url = linked;
  }
  const dimension = (attribute: string, natural: number) => {
    const value = Number(node.getAttribute(attribute));
    return Number.isFinite(value) && value > 0 ? value : natural > 0 ? natural : null;
  };
  return {
    id: `article-image-${index}`,
    url: url.href,
    altText: node.getAttribute('alt')?.trim() || `Article image ${index + 1}`,
    width: dimension('width', node.naturalWidth),
    height: dimension('height', node.naturalHeight),
    rendering: 'native',
  };
}
