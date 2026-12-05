"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import FilterTabs from "@/components/dynamic-content/FilterTabs";
import SmartLink from "@/components/utils/SmartLink";
import { ArrowLeftRight, ArrowRight } from "lucide-react";
import type { TabConfig } from "./latest-tab-config";
import { renderHighlight } from "@/components/utils/renderHighlight";
import { SECTION_HEADING, SECTION_SUBTITLE } from "@/components/location/sectionStyles";

const lessFatCta = "btn btn-ghost btn-sm md:btn-md w-auto";

type TabPayload<Key extends string> = {
  key: Key;
  totalCount: number;
  slugs: string[];
};

type CardLookup = Record<string, ReactNode>;

export type LatestContentFilterProps<Key extends string> = {
  showHeader: boolean;
  description: string;
  ctaHref: string;
  ctaLabel: string;
  tabs: TabPayload<Key>[];
  initialKey: Key;
  cardLookup: CardLookup;
  emptyState: ReactNode;
};

export type LatestContentFilterPresentation<Key extends string> = {
  tabConfig: readonly TabConfig<Key>[];
  heading: string;
  highlight: string;
  filterLabel: string;
  ariaLabel: string;
  wrapperClassName: string;
  tabWrapperClassName: string;
  gridClassName: string;
};

export default function LatestContentFilter<Key extends string>({
  showHeader,
  description,
  ctaHref,
  ctaLabel,
  tabs,
  initialKey,
  cardLookup,
  emptyState,
  presentation,
}: LatestContentFilterProps<Key> & { presentation: LatestContentFilterPresentation<Key> }) {
  const [selected, setSelected] = useState<Key>(initialKey);

  const computedTabs = useMemo(
    () =>
      tabs.map((tab) => {
        const config = presentation.tabConfig.find((config) => config.key === tab.key);
        return {
          key: tab.key,
          label: config?.label ?? tab.key,
          icon: config?.icon,
          terms: [],
          totalCount: tab.totalCount,
          selectedCount: 0,
        };
      }),
    [tabs, presentation.tabConfig],
  );

  const active = useMemo(() => {
    const found = tabs.find((tab) => tab.key === selected);
    if (found) return found;
    return tabs[0] ?? null;
  }, [selected, tabs]);

  const renderFilterTabs = () => (
    <div className={`${presentation.tabWrapperClassName} ${showHeader ? "mt-3" : "mb-8"}`}>
      <FilterTabs
        tabs={computedTabs}
        activeKey={selected}
        onTabChange={(key) => setSelected(key as Key)}
        isLoading={false}
        ariaLabel={presentation.ariaLabel}
      >
        {() => null}
      </FilterTabs>
    </div>
  );
  const renderedHeading = renderHighlight(presentation.heading, presentation.highlight);

  return (
    <div className={presentation.wrapperClassName}>
      {showHeader ? (
        <div className="text-center">
          <h2 className={SECTION_HEADING}>{renderedHeading}</h2>
          <div className="max-w-3xl mx-auto text-center">
            <p className={SECTION_SUBTITLE}>{description}</p>
          </div>
          <p className="text-slate-500 text-xs leading-none uppercase font-semibold">
            <ArrowLeftRight className="h-3 w-3 mr-1 text-(--brand-blue) inline" />
            {presentation.filterLabel}
          </p>
          {renderFilterTabs()}
        </div>
      ) : (
        renderFilterTabs()
      )}

      {showHeader && (
        <div className="mt-6 text-right">
          <SmartLink
            href={ctaHref}
            className={lessFatCta}
            title={ctaLabel}
            data-icon-affordance="right"
            proseGuard
          >
            {ctaLabel}
            <ArrowRight className="inline w-4 h-4 ml-2 icon-affordance" />
          </SmartLink>
        </div>
      )}

      <div key={selected} className={`mt-8 ${presentation.gridClassName}`}>
        {active && active.slugs.length > 0
          ? active.slugs.map((slug, index) => {
              const card = cardLookup[slug];
              if (!card) return null;
              return (
                <div
                  key={slug}
                  className="h-full min-w-0 motion-safe:animate-lp-fade-in"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  {card}
                </div>
              );
            })
          : emptyState}
      </div>

      <style jsx global>{`
        @keyframes lp-fade-in {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: none; }
        }
        .animate-lp-fade-in { animation: lp-fade-in .28s ease-out both; }
        /* Tailwind variant friendly: use with motion-safe:animate-lp-fade-in */
      `}</style>
    </div>
  );
}
