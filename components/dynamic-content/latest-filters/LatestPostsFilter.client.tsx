"use client";

import LatestContentFilter, {
  type LatestContentFilterProps,
  type LatestContentFilterPresentation,
} from "./LatestContentFilter.client";
import { POST_TAB_CONFIG, type CategoryKey } from "./latest-tab-config";
import { BLOG_PREVIEW_GRID_CLASS } from "@/components/dynamic-content/card-utils";

const presentation = {
  tabConfig: POST_TAB_CONFIG,
  heading: "Latest Roofing Insights",
  highlight: "Roofing Insights",
  filterLabel: "Filter by Category",
  ariaLabel: "Latest blog filters",
  wrapperClassName: "mt-24 px-4 max-w-[1600px] mx-auto",
  tabWrapperClassName: "flex min-w-0 justify-center",
  gridClassName: BLOG_PREVIEW_GRID_CLASS,
} satisfies LatestContentFilterPresentation<CategoryKey>;

export default function LatestPostsFilter(props: LatestContentFilterProps<CategoryKey>) {
  return <LatestContentFilter {...props} presentation={presentation} />;
}
