import { SITE_ORIGIN } from './lib/seo/site';
import { REVIEW_PATHS, type ReviewRedirect } from './lib/content/review-redirects.mjs';
import { NextResponse, type NextRequest } from 'next/server';
import { deploymentBundle } from './lib/content/deployment-snapshot.mjs';
import {
  isLegacyMediaPath,
  resolveLegacyMediaRedirect,
  type LegacyMediaRedirect,
} from './lib/content/legacy-media-redirects.mjs';

const energyEfficientLegacyPath =
  '/🌞-energy-efficient-roofing-options-for-florida-homes-save-money-and-beat-the-heat-☀💸🏠';

const goneRoutePrefixes = [
  '/project_category/ellenton',
  '/project_category/englewood',
  '/project_category/parrish',
  '/project-category/ellenton',
  '/project-category/englewood',
  '/project-category/parrish',
  '/parrish-roofing-contractor',
  '/ellenton-roofing-contractor',
  '/englewood-roofing-contractor',
  '/about/tony',
  '/about/adam-2',
  '/about/stephanie',
  '/open-for-business-update-covid-19-safety-measures',
  '/know-about-tile-roof-repair',
  '/seven-ways-to-make-sure-your-roofing-contractor-will-rip-you-off',
  '/about/kris-marszalek',
  '/the-right-place',
  '/sonshine-roofing',
] as const;

function normalizedLegacyPath(pathname: string): string {
  let decoded = pathname;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }

  const withoutVariationSelectors = decoded.replaceAll('\uFE0F', '');
  return withoutVariationSelectors.length > 1
    ? withoutVariationSelectors.replace(/\/+$/u, '')
    : withoutVariationSelectors;
}

function matchesGoneRoute(pathname: string): boolean {
  return goneRoutePrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname.replace(/\/$/, '');
  if (REVIEW_PATHS.includes(path)) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return new NextResponse(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const snapshot = deploymentBundle().snapshots['editorial.json'] as {
      reviewRedirects: ReviewRedirect[];
    };
    const rule = snapshot.reviewRedirects.find(item => item.sourcePath === path);
    if (!rule) throw new Error('Missing review redirect in deployment snapshot.');
    const response = NextResponse.redirect(new URL(rule.destination, SITE_ORIGIN), rule.statusCode);
    if (path === '/reviews') response.headers.set('Cache-Control', 'no-store');
    return response;
  }
  if (isLegacyMediaPath(req.nextUrl.pathname)) {
    const snapshot = deploymentBundle().snapshots['editorial.json'] as {
      legacyMediaRedirects: LegacyMediaRedirect[];
    };
    const rule = resolveLegacyMediaRedirect(req.url, snapshot.legacyMediaRedirects);
    if (rule) return NextResponse.redirect(rule.destination, rule.statusCode);
  }
  const pathname = normalizedLegacyPath(req.nextUrl.pathname);

  if (pathname === energyEfficientLegacyPath) {
    return NextResponse.redirect(
      new URL('/energy-efficient-roofing-options-florida', req.url),
      308,
    );
  }

  if (pathname !== '/truck-for-sale' && !matchesGoneRoute(pathname)) return NextResponse.next();

  return new NextResponse('Gone', {
    status: 410,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
