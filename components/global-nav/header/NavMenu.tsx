"use client";
import SmartLink from "@/components/utils/SmartLink";
import { useRef, useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Smartphone,
  UserSearch,
  HandCoins,
  Hammer,
  Wrench,
  Search,
  ShieldCheck,
  PlayCircle,
  Newspaper,
  BookOpen,
  HelpCircle,
  Eye,
  Home as HomeIcon,
  Image as ImageIcon,
  HardHat,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/lib/routes";
import { NAV_MAIN } from "@/lib/routes";
import { MobileMenu } from "./MobileMenu";

type Item = NavItem;

const NAV_ICONS: Record<string, LucideIcon> = {
  About: UserSearch,
  Financing: HandCoins,
  "Roofing Services": HardHat,
  "Roof Replacement": Hammer,
  "Roof Repair": Wrench,
  "Roof Inspection": Search,
  "Roof Maintenance": ShieldCheck,
  "Referral Program": HandCoins,
  "Our Work": Eye,
  "Project Gallery": ImageIcon,
  "Video Library": PlayCircle,
  Blog: Newspaper,
  "Roofing Glossary": BookOpen,
  FAQ: HelpCircle,
  Home: HomeIcon,
  Contact: Smartphone,
  "Contact Us": Smartphone,
};

const TARGET_CHILD_PARENTS = new Set(["Roofing Services", "Our Work"]);
const CONTACT_LABELS = new Set(["Contact", "Contact Us"]);
const CHILD_CHEVRON_CLASS = "icon-affordance h-4 w-4 text-slate-500";
const ENTRY_MOTION_CLASS =
  "transition-all duration-150 ease-out motion-reduce:transform-none motion-reduce:translate-none motion-reduce:rotate-none motion-reduce:scale-none motion-reduce:opacity-100 motion-reduce:transition-none";

function LabelWithIcon({ label, iconClassName }: { label: string; iconClassName?: string }) {
  const Icon = NAV_ICONS[label];
  return (
    <span className="inline-flex font-display uppercase font-semibold items-center">
      {Icon && (
        <Icon
          className={cn("h-4 w-4 inline mr-2", iconClassName ?? "text-(--brand-blue)")}
          aria-hidden="true"
        />
      )}
      {label}
    </span>
  );
}

/* ===== Animation tuning knobs (edit these values to adjust speeds/delays) ===== */
// Close-delay when the cursor leaves a menu (hover intent)
const HOVER_CLOSE_DELAY_MS = 120;
// Container fade+lift duration for dropdown/flyout panels
const PANEL_DURATION_MS = 150;
// Chevron/caret rotation duration
const CARET_DURATION_MS = 200;
// Stagger timings for list items
const ITEM_STAGGER_BASE_MS = 70; // first item delay
const ITEM_STAGGER_STEP_MS = 50; // per-item additional delay
const LEVEL_BONUS_MS = 20;       // extra delay per nested level (deeper = later)

/* ===== Desktop (fixed) ===== */
function DesktopMenu({
  transparent,
  navigation,
}: {
  transparent: boolean;
  navigation: Item[];
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enterFrame = useRef<number | null>(null);
  const [enteredPanel, setEnteredPanel] = useState(false);
  const menuRef = useRef<HTMLUListElement>(null);
  const keyboardInteraction = useRef(true);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (enterFrame.current) cancelAnimationFrame(enterFrame.current);
  }, []);

  const closeMenu = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (enterFrame.current) cancelAnimationFrame(enterFrame.current);
    setEnteredPanel(false);
    setOpenIndex(null);
  };

  const holdOpen = (i: number) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (enterFrame.current) cancelAnimationFrame(enterFrame.current);
    setOpenIndex(i);
    setEnteredPanel(false);
    // defer to next frame so transitions can see initial state
    enterFrame.current = requestAnimationFrame(() => setEnteredPanel(true));
  };
  const scheduleClose = (i: number) => {
    // A pointer click also focuses links; only keyboard use should retain the menu.
    if (keyboardInteraction.current && menuRef.current?.children[i]?.contains(document.activeElement)) return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(closeMenu, HOVER_CLOSE_DELAY_MS);
  };

  return (
    <>
      <ul
        ref={menuRef}
        className="hidden lg:flex items-center gap-4"
        onPointerDownCapture={() => { keyboardInteraction.current = false; }}
        onKeyDownCapture={() => {
          keyboardInteraction.current = true;
          if (closeTimer.current) clearTimeout(closeTimer.current);
        }}
        onClick={(event) => {
          // Also dismiss same-page links, which do not change the pathname.
          if ((event.target as Element).closest("a[href]")) closeMenu();
        }}
      >
        {navigation.map((item, i) => (
          <li
            key={item.label}
            className="relative"
            onMouseEnter={() => holdOpen(i)}
            onMouseLeave={() => scheduleClose(i)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
            }}
            onKeyDown={(event) => {
              if (event.key !== "Escape" || openIndex !== i) return;
              event.preventDefault();
              event.stopPropagation();
              closeMenu();
              event.currentTarget.querySelector<HTMLElement>("button, a")?.focus();
            }}
          >
            {item.href ? (
              <SmartLink
                href={item.href}
                className={cn(
                  "relative flex items-center whitespace-nowrap px-2 py-2 transition-colors duration-200",
                  item.children && "pr-5",
                  transparent ? "text-white hover:text-white/80" : "text-slate-700 hover:text-(--brand-blue)",
                  CONTACT_LABELS.has(item.label) && "phone-affordance"
                )}
              >
                <LabelWithIcon
                  label={item.label}
                  iconClassName={cn(
                    transparent ? "text-(--brand-orange)" : "text-(--brand-blue)",
                    CONTACT_LABELS.has(item.label) && "phone-affordance-icon"
                  )}
                />
                {item.children && (
                  <>
                    {/* ANIM: Caret rotation speed — edit CARET_DURATION_MS (and/or Tailwind duration class) */}
                    <ChevronDown
                      className={cn(
                        "pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 h-4 w-4 opacity-70 transition-transform duration-200",
                        openIndex === i ? "rotate-180" : "rotate-0",
                        transparent ? "text-white" : "text-slate-400"
                      )}
                      style={{ transitionDuration: `${CARET_DURATION_MS}ms` }}
                      aria-hidden="true"
                    />
                  </>
                )}
              </SmartLink>
            ) : (
              <button
                type="button"
                className={cn(
                  "relative flex items-center whitespace-nowrap px-2 py-2 transition-colors duration-200",
                  item.children && "pr-5",
                  transparent ? "text-white hover:text-white/80" : "text-slate-700 hover:text-(--brand-blue)"
                )}
                aria-haspopup={item.children ? "menu" : undefined}
                aria-expanded={item.children ? openIndex === i : undefined}
                onClick={item.children ? () => holdOpen(i) : undefined}
              >
                <LabelWithIcon
                  label={item.label}
                  iconClassName={transparent ? "text-(--brand-orange)" : "text-(--brand-blue)"}
                />
                {item.children && (
                  <>
                    {/* ANIM: Caret rotation speed — edit CARET_DURATION_MS (and/or Tailwind duration class) */}
                    <ChevronDown
                      className={cn(
                        "pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 h-4 w-4 opacity-70 transition-transform duration-200",
                        openIndex === i ? "rotate-180" : "rotate-0",
                        transparent ? "text-white" : "text-slate-400"
                      )}
                      style={{ transitionDuration: `${CARET_DURATION_MS}ms` }}
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
            )}

            {item.children && openIndex === i && (
              <>
                {/* ANIM: Panel fade+lift speed — edit PANEL_DURATION_MS (and/or Tailwind 'duration-150') */}
                <div
                  className={cn(
                    "absolute left-0 top-full mt-2 min-w-75 rounded-xl border bg-white border-blue-200 shadow-lg origin-top",
                    ENTRY_MOTION_CLASS,
                    enteredPanel ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-1 scale-[0.98]"
                  )}
                  style={{ transitionDuration: `${PANEL_DURATION_MS}ms` }}
                  onMouseEnter={() => holdOpen(i)}
                  onMouseLeave={() => scheduleClose(i)}
                >
                  <MenuLevel items={item.children} level={1} parentLabel={item.label} />
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/* ===== Nested menu list (scoped hover) ===== */
function MenuLevel({ items, level, parentLabel }: { items: Item[]; level: number; parentLabel?: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    return () => {
      cancelAnimationFrame(id);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  const holdOpen = (i: number) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenIndex(i);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenIndex(null), 120);
  };

  return (
    <ul className={cn("py-2", level > 1 && "px-2")}>
      {items.map((child, i) => {
        const hasKids = !!child.children?.length;
        const showChevron = !hasKids && TARGET_CHILD_PARENTS.has(parentLabel ?? "");

        return (
          <li
            key={child.label}
            className={cn(
              "relative",
              ENTRY_MOTION_CLASS,
              entered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
            )}
            style={{ transitionDelay: `${Math.min(300, ITEM_STAGGER_BASE_MS + i * ITEM_STAGGER_STEP_MS + (level - 1) * LEVEL_BONUS_MS)}ms` }}
            onMouseEnter={() => holdOpen(i)}
            onMouseLeave={scheduleClose}
          >
            {child.href ? (
              <SmartLink
                href={child.href}
                className="flex items-center justify-between gap-2 px-3 py-2 text-slate-700 hover:bg-[#0045d7]/5 hover:text-(--brand-blue)"
                data-icon-affordance={showChevron ? "right" : undefined}
              >
                <LabelWithIcon label={child.label} />
                {hasKids ? (
                  <>
                    {/* ANIM: Nested caret rotation — edit CARET_DURATION_MS */}
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 opacity-70 transition-transform duration-200",
                        openIndex === i ? "rotate-90" : "-rotate-90"
                      )}
                      style={{ transitionDuration: `${CARET_DURATION_MS}ms` }}
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  showChevron ? (
                    <ChevronRight className={CHILD_CHEVRON_CLASS} aria-hidden="true" />
                  ) : null
                )}
              </SmartLink>
            ) : (
              <button
                type="button"
                className="w-full text-left flex items-center justify-between gap-2 px-3 py-2 text-xl text-slate-700 hover:bg-slate-50 hover:text-brand-blue rounded-lg"
                aria-haspopup={hasKids ? "menu" : undefined}
                aria-expanded={openIndex === i || undefined}
                onClick={() => holdOpen(i)}
              >
                <LabelWithIcon label={child.label} />
                {hasKids && (
                  <>
                    {/* ANIM: Nested caret rotation — edit CARET_DURATION_MS */}
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 opacity-70 transition-transform duration-200",
                        openIndex === i ? "rotate-90" : "-rotate-90"
                      )}
                      style={{ transitionDuration: `${CARET_DURATION_MS}ms` }}
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
            )}

            {hasKids && openIndex === i && (
              <>
                {/* ANIM: Panel fade+lift speed — edit PANEL_DURATION_MS (and/or Tailwind 'duration-150') */}
                <div
                  // keep open while inside the flyout
                  onMouseEnter={() => holdOpen(i)}
                  onMouseLeave={scheduleClose}
                  className={cn(
                    "md:absolute md:left-full md:top-0",
                    "md:pl-2",
                    "min-w-60 rounded-xl border bg-white shadow-lg origin-top-left",
                    ENTRY_MOTION_CLASS,
                    entered ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-1 scale-[0.98]"
                  )}
                  style={{ transitionDuration: `${PANEL_DURATION_MS}ms` }}
                >
                  {/* optional invisible bridge in case of super fast mouse moves */}
                  <div className="pointer-events-none absolute -left-2 top-0 h-full w-3" />
                  <div className="pointer-events-auto">
                    <MenuLevel
                      items={child.children!}
                      level={level + 1}
                      parentLabel={child.label}
                    />
                  </div>
                </div>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

type NavMenuProps = {
  transparent: boolean;
  navigation?: NavItem[];
  homeHref: string;
  phoneDisplay: string;
  brandName: string;
  logoSrc: string;
  logoAlt: string;
};

export function NavMenu({ transparent, navigation, homeHref, phoneDisplay, brandName, logoSrc, logoAlt }: NavMenuProps) {
  const pathname = usePathname();
  const resolvedNavigation =
    navigation?.length ? (navigation as Item[]) : (NAV_MAIN as Item[]);

  return (
    <nav className="ml-auto flex items-center gap-3 lg:ml-0 lg:flex-1 lg:justify-center">
      <DesktopMenu key={`desktop:${pathname}`} transparent={transparent} navigation={resolvedNavigation} />
      <MobileMenu key={`mobile:${pathname}`} pathname={pathname} navigation={resolvedNavigation} homeHref={homeHref} phoneDisplay={phoneDisplay} brandName={brandName} logoSrc={logoSrc} logoAlt={logoAlt} transparent={transparent} />
    </nav>
  );
}
