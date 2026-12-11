"use client";
import SmartLink from "@/components/utils/SmartLink";
import { useRef, useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/lib/routes";
import { NAV_MAIN, normalizeHeaderNavigation } from "@/lib/routes";
import { MobileMenu } from "./MobileMenu";

type Item = NavItem;

const LABEL_CLASS = "inline-flex items-center font-display font-semibold uppercase";
const TOP_LEVEL_CLASS = "relative flex items-center whitespace-nowrap px-2 py-2 transition-colors duration-200";
const SUBMENU_LINK_CLASS = "flex items-center justify-between gap-2 px-3 py-2 text-slate-700 hover:bg-[#0045d7]/5 hover:text-(--brand-blue)";
const ENTRY_MOTION_CLASS =
  "transition-all duration-150 ease-out motion-reduce:transform-none motion-reduce:translate-none motion-reduce:rotate-none motion-reduce:scale-none motion-reduce:opacity-100 motion-reduce:transition-none";

function DropdownChevron({ open, nested = false, transparent = false }: { open: boolean; nested?: boolean; transparent?: boolean }) {
  return (
    <ChevronDown
      className={cn(
        "pointer-events-none h-4 w-4 opacity-70 transition-transform duration-200 motion-reduce:transition-none",
        nested
          ? (open ? "rotate-90" : "-rotate-90")
          : ["absolute right-1 top-1/2 -translate-y-1/2", open ? "rotate-180" : "rotate-0", transparent ? "text-white" : "text-slate-400"],
      )}
      aria-hidden="true"
    />
  );
}

/* ===== Animation tuning knobs (edit these values to adjust speeds/delays) ===== */
// Close-delay when the cursor leaves a menu (hover intent)
const HOVER_CLOSE_DELAY_MS = 120;
// Container fade+lift duration for dropdown/flyout panels
const PANEL_DURATION_MS = 150;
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
        className="hidden lg:flex items-center gap-2 xl:gap-4"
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
                  TOP_LEVEL_CLASS,
                  item.children && "pr-5",
                  transparent ? "text-white hover:text-white/80" : "text-slate-700 hover:text-(--brand-blue)"
                )}
              >
                <span className={LABEL_CLASS}>{item.label}</span>
                {item.children && <DropdownChevron open={openIndex === i} transparent={transparent} />}
              </SmartLink>
            ) : (
              <button
                type="button"
                className={cn(
                  TOP_LEVEL_CLASS,
                  item.children && "pr-5",
                  transparent ? "text-white hover:text-white/80" : "text-slate-700 hover:text-(--brand-blue)"
                )}
                aria-haspopup={item.children ? "menu" : undefined}
                aria-expanded={item.children ? openIndex === i : undefined}
                onClick={item.children ? () => holdOpen(i) : undefined}
              >
                <span className={LABEL_CLASS}>{item.label}</span>
                {item.children && <DropdownChevron open={openIndex === i} transparent={transparent} />}
              </button>
            )}

            {item.children && openIndex === i && (
              <>
                {/* ANIM: Panel fade+lift speed — edit PANEL_DURATION_MS (and/or Tailwind 'duration-150') */}
                <div
                  className={cn(
                    "absolute left-0 top-full mt-2 min-w-50 rounded-xl border bg-white border-blue-200 shadow-lg origin-top",
                    ENTRY_MOTION_CLASS,
                    enteredPanel ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-1 scale-[0.98]"
                  )}
                  style={{ transitionDuration: `${PANEL_DURATION_MS}ms` }}
                  onMouseEnter={() => holdOpen(i)}
                  onMouseLeave={() => scheduleClose(i)}
                >
                  <MenuLevel items={item.children} level={1} />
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
function MenuLevel({ items, level }: { items: Item[]; level: number }) {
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
                className={SUBMENU_LINK_CLASS}
              >
                <span className={LABEL_CLASS}>{child.label}</span>
                {hasKids && <DropdownChevron open={openIndex === i} nested />}
              </SmartLink>
            ) : (
              <button
                type="button"
                className="w-full text-left flex items-center justify-between gap-2 px-3 py-2 text-xl text-slate-700 hover:bg-slate-50 hover:text-brand-blue rounded-lg"
                aria-haspopup={hasKids ? "menu" : undefined}
                aria-expanded={openIndex === i || undefined}
                onClick={() => holdOpen(i)}
              >
                <span className={LABEL_CLASS}>{child.label}</span>
                {hasKids && <DropdownChevron open={openIndex === i} nested />}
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
  const resolvedNavigation = normalizeHeaderNavigation(navigation?.length ? navigation : NAV_MAIN);

  return (
    <nav className="ml-auto flex items-center gap-3 lg:ml-0 lg:flex-1 lg:justify-center">
      <DesktopMenu key={`desktop:${pathname}`} transparent={transparent} navigation={resolvedNavigation} />
      <MobileMenu key={`mobile:${pathname}`} pathname={pathname} navigation={resolvedNavigation} homeHref={homeHref} phoneDisplay={phoneDisplay} brandName={brandName} logoSrc={logoSrc} logoAlt={logoAlt} transparent={transparent} />
    </nav>
  );
}
