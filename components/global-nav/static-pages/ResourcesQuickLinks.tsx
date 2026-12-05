import { Image as ImageIcon, PlayCircle, Newspaper, BookOpen, HelpCircle, Eye } from "lucide-react";

import QuickLinksPanel, { type QuickLinkItem, type QuickLinksPalette } from "@/components/global-nav/static-pages/QuickLinksPanel";

const LINKS: QuickLinkItem[] = [
  {
    href: "/project",
    label: "Project Gallery",
    description: "Browse real installations and customer transformations across Sarasota.",
    Icon: ImageIcon,
  },
  {
    href: "/video-library",
    label: "Video Library",
    description: "Watch quick explainers and behind-the-scenes footage from our team.",
    Icon: PlayCircle,
  },
  {
    href: "/blog",
    label: "Blog",
    description: "Stay current with expert roofing tips, trends, and neighborhood news.",
    Icon: Newspaper,
  },
  {
    href: "/roofing-glossary",
    label: "Roofing Glossary",
    description: "Get plain-language definitions for the roofing terms that matter most.",
    Icon: BookOpen,
  },
  {
    href: "/faq",
    label: "FAQ",
    description: "Find answers to the questions Sarasota homeowners ask most often.",
    Icon: HelpCircle,
  },
];

const PALETTE: QuickLinksPalette = {
  activeBorderClass: "border-(--brand-blue)",
  hoverBorderClass: "hover:border-(--brand-blue)",
  hoverBackgroundClass: "hover:bg-blue-50",
  focusRingClass: "focus-visible:ring-(--brand-blue)",
  titleIconClassName: "text-(--brand-blue)",
  iconGradientFromClass: "from-[#0045d7]",
  iconGradientToClass: "to-[#00e3fe]",
};

export type ResourcesQuickLinksProps = {
  unboxed?: boolean;
  activePath?: string;
};

export default function ResourcesQuickLinks({ activePath = "/", unboxed = false }: ResourcesQuickLinksProps) {
  return (
    <QuickLinksPanel
      unboxed={unboxed}
      title="See Our Work"
      titleIcon={Eye}
      links={LINKS}
      palette={PALETTE}
      activePath={activePath}
    />
  );
}
