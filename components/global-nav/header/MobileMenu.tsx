"use client";

import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ChevronRight, Menu, Smartphone, X } from "lucide-react";
import SmartLink from "@/components/utils/SmartLink";
import StaticImage from "@/components/media/StaticMediaProvider";
import { InstantQuoteCTA } from "./InstantQuoteCTA";
import { normalizePathname, ROUTES, type NavItem } from "@/lib/routes";
import { cn } from "@/lib/utils";

const FOCUS_CLASS = "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-(--brand-blue)";

type MobileMenuProps = {
  navigation: NavItem[];
  pathname: string;
  homeHref: string;
  phoneDisplay: string;
  brandName: string;
  logoSrc: string;
  logoAlt: string;
  transparent: boolean;
};

type MenuLevel = { item: NavItem; triggerIndex: number; scrollTop: number };

type DialogProps = MobileMenuProps & {
  opener: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
};

function FocusedMenu({ navigation, pathname, homeHref, phoneDisplay, brandName, logoSrc, logoAlt, opener, onClose }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLElement>(null);
  const releaseRef = useRef<(() => void) | null>(null);
  const nextFocus = useRef<{ index?: number; scrollTop: number } | null>(null);
  const [trail, setTrail] = useState<MenuLevel[]>([]);
  const current = trail.at(-1)?.item;
  const items = current?.children ?? [{ label: "Home", href: homeHref }, ...navigation];
  const rowClassName = cn(
    "flex min-h-16 w-full items-center justify-between gap-4 py-3 text-left font-display font-bold uppercase leading-tight tracking-normal aria-[current=page]:text-(--brand-blue) aria-[current=page]:underline aria-[current=page]:decoration-1 aria-[current=page]:underline-offset-4",
    FOCUS_CLASS,
    current ? "border-b border-slate-200 text-lg" : "rounded-sm text-2xl max-[359px]:text-xl",
  );

  const close = useCallback(() => {
    // Release synchronously before SmartLink begins route or hash navigation.
    // A deferred scroll restoration would overwrite the new destination's scroll.
    releaseRef.current?.();
    onClose();
  }, [onClose]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const returnFocus = opener.current;
    const body = document.body;
    const root = document.documentElement;
    const openingUrl = window.location.href;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    const properties = ["position", "top", "left", "right", "width", "overflow", "padding-right"];
    const savedStyles = properties.map((property) => ({
      property, value: body.style.getPropertyValue(property), priority: body.style.getPropertyPriority(property),
    }));
    const previousLock = root.dataset.scrollLock;
    const previousOffset = root.style.getPropertyValue("--scroll-lock-offset");
    const scrollbar = Math.max(0, window.innerWidth - root.clientWidth);
    const paddingRight = Number.parseFloat(getComputedStyle(body).paddingRight) || 0;
    Object.assign(body.style, {
      position: "fixed", top: `-${scrollY}px`, left: "0", right: "0", width: "100%", overflow: "hidden",
    });
    if (scrollbar) body.style.paddingRight = `${paddingRight + scrollbar}px`;
    root.dataset.scrollLock = "true";
    root.style.setProperty("--scroll-lock-offset", `${scrollbar}px`);

    // The native modal top layer isolates every background node, including
    // consent/chat portals added after opening, and supplies browser focus rules.
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      if (dialog.open) dialog.close();
      savedStyles.forEach(({ property, value, priority }) => {
        if (value) body.style.setProperty(property, value, priority);
        else body.style.removeProperty(property);
      });
      if (previousLock === undefined) delete root.dataset.scrollLock;
      else root.dataset.scrollLock = previousLock;
      if (previousOffset) root.style.setProperty("--scroll-lock-offset", previousOffset);
      else root.style.removeProperty("--scroll-lock-offset");
      const sameLocation = window.location.href === openingUrl;
      if (sameLocation) window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
      if (sameLocation && returnFocus?.isConnected && returnFocus.getClientRects().length) {
        returnFocus.focus({ preventScroll: true });
      }
    };
    releaseRef.current = release;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onBreakpoint = () => { if (desktop.matches) close(); };
    desktop.addEventListener("change", onBreakpoint);
    window.addEventListener("popstate", close);
    onBreakpoint();
    return () => {
      desktop.removeEventListener("change", onBreakpoint);
      window.removeEventListener("popstate", close);
      release();
      releaseRef.current = null;
    };
  }, [close, opener]);

  useLayoutEffect(() => {
    const focus = nextFocus.current;
    if (!focus) return;
    const content = contentRef.current;
    if (content) content.scrollTop = focus.scrollTop;
    const target = focus.index === undefined
      ? titleRef.current
      : content?.querySelector<HTMLElement>(`[data-nav-index="${focus.index}"]`);
    target?.focus({ preventScroll: true });
    nextFocus.current = null;
  }, [trail]);

  const enter = (item: NavItem, triggerIndex: number) => {
    nextFocus.current = { scrollTop: 0 };
    setTrail((previous) => [...previous, { item, triggerIndex, scrollTop: contentRef.current?.scrollTop ?? 0 }]);
  };
  const back = () => {
    const parent = trail.at(-1);
    if (!parent) return;
    nextFocus.current = { index: parent.triggerIndex, scrollTop: parent.scrollTop };
    setTrail((previous) => previous.slice(0, -1));
  };
  const isCurrent = (href: string) => !/^[a-z]+:/i.test(href) && normalizePathname(href) === normalizePathname(pathname);

  return (
    <dialog
      id="mobile-nav"
      ref={dialogRef}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden overscroll-contain border-0 bg-white p-0 font-sans text-(--ink-900) backdrop:bg-white"
      aria-modal="true"
      aria-labelledby="mobile-nav-title"
      onCancel={(event) => { event.preventDefault(); event.stopPropagation(); close(); }}
      onKeyDown={(event) => {
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); return; }
        if (event.key !== "Tab") return;
        const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]'))
          .filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden");
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first?.focus();
        }
      }}
    >
      <div className="mx-auto flex h-full min-h-0 max-w-3xl flex-col">
        <header className="flex min-h-19 shrink-0 items-center justify-between gap-3 border-b border-slate-200 pt-[max(.75rem,env(safe-area-inset-top))] pr-[max(1.25rem,env(safe-area-inset-right))] pb-3 pl-[max(1.25rem,env(safe-area-inset-left))] max-[359px]:gap-2 max-[359px]:px-4 [@media(max-height:480px)]:min-h-16 [@media(max-height:480px)]:py-2">
          <div className="flex min-w-0 items-center gap-3 max-[359px]:gap-1.5">
            {current && (
              <button type="button" className={cn("inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center gap-1 px-0.5 py-2 text-sm font-semibold text-(--brand-blue)", FOCUS_CLASS)} onClick={back} aria-label={`Back to ${trail.length === 1 ? "main menu" : trail.at(-2)?.item.label}`}>
                <ArrowLeft aria-hidden="true" size={18} /> Back
              </button>
            )}
            {!current && (
              <SmartLink href={homeHref} className={cn("flex min-h-12 items-center", FOCUS_CLASS)} aria-label={`${brandName} home`} onClick={close}>
                <StaticImage src={logoSrc} alt={logoAlt} decorative={logoSrc.startsWith("static:")} width={106} height={40} loading="eager" className="h-10 w-auto object-contain" />
              </SmartLink>
            )}
            <h2 id="mobile-nav-title" ref={titleRef} className={current ? "m-0 font-sans text-base leading-snug font-semibold tracking-tight wrap-anywhere focus:outline-none max-[359px]:text-sm" : "sr-only"} tabIndex={-1}>{current?.label ?? "Menu"}</h2>
          </div>
          <button type="button" ref={closeRef} className={cn("grid size-12 shrink-0 place-items-center rounded-full border border-slate-200 p-0", FOCUS_CLASS)} onClick={close} aria-label="Close menu">
            <X aria-hidden="true" size={22} />
          </button>
        </header>
        <nav id="mobile-nav-content" ref={contentRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-py-4 py-6 pr-[max(1.5rem,env(safe-area-inset-right))] pl-[max(1.5rem,env(safe-area-inset-left))] max-[359px]:px-5 [@media(max-height:480px)]:py-4" aria-label={current?.label ?? "Main navigation"}>
          <div key={trail.length ? trail.map(({ item }) => item.label).join("/") : "root"} className="animate-fade-in motion-reduce:animate-none">
            <ul className="m-0 list-none p-0">
              {current?.href && (
                <li><SmartLink href={current.href} className={rowClassName} onClick={close} aria-current={isCurrent(current.href) ? "page" : undefined}>
                  <span className="min-w-0 wrap-anywhere">{current.label} overview</span><ArrowRight className="shrink-0 text-(--brand-blue)" size={20} aria-hidden="true" />
                </SmartLink></li>
              )}
              {items.map((item, index) => (
                <li key={`${index}-${item.label}`}>
                  {item.children?.length ? (
                    <button type="button" className={rowClassName} data-nav-index={index} aria-controls="mobile-nav-content" onClick={() => enter(item, index)}>
                      <span className="min-w-0 wrap-anywhere">{item.label}</span><ChevronRight className="shrink-0 text-(--brand-blue)" size={21} aria-hidden="true" />
                    </button>
                  ) : item.href ? (
                    <SmartLink href={item.href} className={rowClassName} data-nav-index={index} onClick={close} aria-current={isCurrent(item.href) ? "page" : undefined}>
                      <span className="min-w-0 wrap-anywhere">{item.label}</span><ChevronRight className="shrink-0 text-(--brand-blue)" size={20} aria-hidden="true" />
                    </SmartLink>
                  ) : <span className="block py-4 font-display uppercase text-slate-600">{item.label}</span>}
                </li>
              ))}
            </ul>
          </div>
        </nav>
        <footer className="grid shrink-0 gap-2 border-t border-slate-200 bg-white pt-4 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] [@media(max-height:480px)]:grid-cols-2 [@media(max-height:480px)]:py-2.5">
          <InstantQuoteCTA className="min-h-12 w-full justify-center px-4 py-3" onClick={close} />
          <SmartLink
            href={ROUTES.contact}
            onClick={close}
            className="mt-4 text-center text-lg leading-snug text-slate-600 [@media(max-height:480px)]:col-span-full [@media(max-height:480px)]:m-0">
              <Smartphone className="h-5 w-5 inline mr-2" />
              {phoneDisplay}
            </SmartLink>
        </footer>
      </div>
    </dialog>
  );
}

export function MobileMenu(props: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  return (
    <div className="lg:hidden ml-auto">
      <button
        type="button"
        ref={buttonRef}
        className={cn(
          "inline-flex min-h-12 min-w-22 items-center justify-center gap-2 font-semibold transition-colors duration-200",
          "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-(--brand-orange)",
          "max-[479px]:min-w-16 max-[479px]:gap-1 max-[479px]:px-1.5 max-[479px]:text-xs max-[359px]:min-w-12 max-[359px]:flex-col max-[359px]:gap-0.5 max-[359px]:px-1 max-[359px]:leading-tight",
          props.transparent ? "text-white text-lg" : "text-base text-(--brand-blue)",
        )}
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-haspopup="dialog"
      >
        <Menu className="max-[479px]:size-4" size={props.transparent ? 20 : 16} aria-hidden="true"  /><span>Menu</span>
      </button>
      {open && createPortal(<FocusedMenu {...props} opener={buttonRef} onClose={close} />, document.body)}
    </div>
  );
}
