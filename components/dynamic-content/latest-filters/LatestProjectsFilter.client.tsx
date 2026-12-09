"use client";

import LatestContentFilter, {
  type LatestContentFilterProps,
  type LatestContentFilterPresentation,
} from "./LatestContentFilter.client";
import { PROJECT_TAB_CONFIG, type MaterialKey } from "./latest-tab-config";
import { PROJECT_PREVIEW_GRID_CLASS } from "@/components/dynamic-content/card-utils";

const presentation = {
  tabConfig: PROJECT_TAB_CONFIG,
  heading: "Shingle, Metal & Tile Roof Replacement",
  highlight: "Shingle, Metal & Tile",
  filterLabel: "Filter by Material",
  ariaLabel: "Latest project filters",
  wrapperClassName: "px-4 max-w-[1600px] mx-auto",
  tabWrapperClassName: "flex justify-center",
  gridClassName: PROJECT_PREVIEW_GRID_CLASS,
} satisfies LatestContentFilterPresentation<MaterialKey>;

export default function LatestProjectsFilter(props: LatestContentFilterProps<MaterialKey>) {
  return <LatestContentFilter {...props} presentation={presentation} />;
}
