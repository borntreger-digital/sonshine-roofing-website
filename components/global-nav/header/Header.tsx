'use client';

import { useHydrated } from '@/lib/ui/use-hydrated';

import SmartLink from '@/components/utils/SmartLink';
import StaticImage from '@/components/media/StaticMediaProvider';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSelectedLayoutSegments } from 'next/navigation';
import { NavMenu } from './NavMenu';
import { InstantQuoteCTA } from './InstantQuoteCTA';
import { cn } from '@/lib/utils';
import type { NavItem } from '@/lib/routes';
import { useSiteSettings } from '@/lib/content/site-settings-context';

const HEADER_COLLAPSE_THRESHOLD = 140; // tweak this to adjust when the header compresses
const HEADER_EXPAND_THRESHOLD = 60; // below this scroll position the header expands again
const UTILITY_BREAKPOINT_CLASS = 'flex'; // tweak this Tailwind breakpoint for the utility strip visibility
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type HeaderProps = {
  navigation?: NavItem[];
  brandName?: string;
  phoneDisplay?: string;
  phoneHref?: string;
  expandedLogoSrc?: string;
  collapsedLogoSrc?: string;
  expandedLogoAlt?: string;
  collapsedLogoAlt?: string;
};

export default function Header({
  navigation,
  brandName: brandNameProp,
  phoneDisplay: phoneDisplayProp,
  phoneHref: phoneHrefProp,
  expandedLogoSrc,
  collapsedLogoSrc,
  expandedLogoAlt,
  collapsedLogoAlt,
}: HeaderProps) {
  const siteSettings = useSiteSettings();
  const brandName = brandNameProp ?? siteSettings.brandName;
  const phoneDisplay = phoneDisplayProp ?? siteSettings.phone;
  const phoneHref = phoneHrefProp ?? siteSettings.phoneHref;
  const ref = useRef<HTMLElement>(null);
  const segments = useSelectedLayoutSegments();
  const locationSlug =
    segments[0] === 'locations' && typeof segments[1] === 'string' ? segments[1] : null;
  // Keep the hero logo pointed at the active location so nested location routes stay scoped.
  const logoHref = locationSlug ? `/locations/${locationSlug}` : '/';
  const initialLanding = segments.length === 0;
  const [scrollState, setScrollState] = useState(() => ({
    collapsed: false,
    progress: initialLanding ? 0 : 1,
  }));
  const stateRef = useRef(scrollState);
  const isLanding = segments.length === 0 || (segments[0] === 'locations' && segments.length === 2);

  useEffect(() => {
    stateRef.current = scrollState;
  }, [scrollState]);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const setVar = () => {
      const headerHeight = el.offsetHeight;
      const anchorPadding = Math.max(headerHeight - 24, 0);
      root.style.setProperty('--header-h', `${headerHeight}px`);
      root.style.setProperty('--sticky-offset', `${anchorPadding}px`);
    };
    setVar();
    const ro = new ResizeObserver(setVar);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ready = useHydrated();

  useIsomorphicLayoutEffect(() => {
    const getEffectiveScrollY = () => {
      const native = window.scrollY;
      if (native > 0) return native;

      const bodyStyleTop = document.body.style.top;
      if (document.body.style.position === 'fixed' && bodyStyleTop) {
        const locked = Math.abs(parseFloat(bodyStyleTop));
        if (!Number.isNaN(locked)) return locked;
      }

      const computedBody = window.getComputedStyle(document.body);
      if (computedBody.position === 'fixed') {
        const locked = Math.abs(parseFloat(computedBody.top || '0'));
        if (!Number.isNaN(locked)) return locked;
      }

      return native;
    };

    const handleScroll = () => {
      const scrollY = getEffectiveScrollY();
      const prev = stateRef.current;

      let nextCollapsed = prev.collapsed;
      if (prev.collapsed) {
        if (scrollY <= HEADER_EXPAND_THRESHOLD) {
          nextCollapsed = false;
        }
      } else if (scrollY >= HEADER_COLLAPSE_THRESHOLD) {
        nextCollapsed = true;
      }

      const nextProgress = isLanding ? (nextCollapsed ? 1 : 0) : 1;

      if (nextCollapsed !== prev.collapsed || nextProgress !== prev.progress) {
        const nextState = { collapsed: nextCollapsed, progress: nextProgress } as const;
        stateRef.current = nextState;
        setScrollState(nextState);
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLanding]);

  const { collapsed, progress } = scrollState;
  const backgroundOpacity = isLanding ? progress : 1;
  const isTransparent = isLanding && backgroundOpacity === 0;
  const isOverlay = isLanding;
  const headerBackground = `rgba(236, 254, 255, ${backgroundOpacity})`;
  const headerBorder = `rgba(191, 219, 254, ${backgroundOpacity})`;
  const backdropBlur = backgroundOpacity > 0 ? `blur(${6 + backgroundOpacity * 6}px)` : 'blur(0px)';
  const expandedLogo =
    expandedLogoSrc ??
    'static:sonshine-roofing-blue-orange-logo';
  const collapsedLogo =
    collapsedLogoSrc ??
    'static:sonshine-roofing-white-orange-logo';
  const logoSrc = !collapsed && isLanding ? collapsedLogo : expandedLogo;
  const logoAlt =
    !collapsed && isLanding
      ? (collapsedLogoAlt ?? `${brandName} logo`)
      : (expandedLogoAlt ?? `${brandName} logo`);


  return (
    <header
      ref={ref}
      className={cn(
        'z-50 border-b w-full',
        isOverlay ? 'fixed top-0 left-0' : 'sticky top-0',
        ready
          ? 'transition-[background-color,border-color,backdrop-filter,box-shadow] duration-200 ease-out'
          : 'transition-none',
        collapsed ? 'shadow-xs' : 'shadow-none',
      )}
      style={{
        backgroundColor: headerBackground,
        borderColor: headerBorder,
        backdropFilter: backdropBlur,
        WebkitBackdropFilter: backdropBlur,
      }}
      data-collapsed={collapsed}
      data-scroll-lock-aware="true"
    >
      <div className={cn('hidden w-full', UTILITY_BREAKPOINT_CLASS)}></div>
      <div
        className={cn(
          'mx-auto flex max-w-7xl items-center flex-row flex-wrap gap-1 px-2 min-[360px]:px-3 min-[480px]:gap-2 min-[480px]:px-4 lg:flex-nowrap lg:gap-4 transition-all duration-300 ease-in-out',
          collapsed ? 'py-0.5' : 'py-[0.4rem]',
        )}
      >
        <SmartLink
          href={logoHref}
          aria-label={logoSrc.startsWith('static:') ? `${brandName} home` : undefined}
          className={cn(
            'flex items-center gap-2 transition-transform duration-200 ease-out lg:shrink-0',
            collapsed ? 'scale-[0.8]' : 'scale-100',
          )}
        >
          <StaticImage
            src={logoSrc}
            alt={logoAlt} decorative={logoSrc.startsWith('static:')}
            aria-label={logoSrc.startsWith('static:') ? undefined : `${brandName} logo`}
            width={106}
            height={40}
            loading="eager"
            priority
            fetchPriority="high"
            className="h-10"
          />
        </SmartLink>
        <SmartLink
          href={phoneHref}
          className={cn(
            'align-baseline text-right md:hidden transition-colors duration-200',
            isTransparent ? 'text-white text-lg' : 'text-(--brand-blue) text-base',
          )}
        >
          <div className="font-semibold px-3 py-1">
            {phoneDisplay}
          </div>
        </SmartLink>
        <NavMenu transparent={isTransparent} navigation={navigation} homeHref={logoHref} phoneDisplay={phoneDisplay} brandName={brandName} logoSrc={expandedLogo} logoAlt={expandedLogoAlt ?? `${brandName} logo`} />
        <div className="hidden lg:block lg:shrink-0">
          <InstantQuoteCTA className="font-sans font-semibold" />
        </div>
      </div>
    </header>
  );
}
