import assert from "node:assert/strict";
import { computeAccessibleName } from "dom-accessibility-api";
import { createReactFixture } from "./lib/react-fixture.mjs";

const mocks = {};
const fixture = createReactFixture(mocks);
const { React, act, load, mount, click, clean, close } = fixture;
let navigationStarted = false;
const navigationScroll = [];
mocks["@/components/utils/SmartLink"] = {
  __esModule: true,
  default: ({ children, onClick, ...props }) => React.createElement("a", {
    ...props,
    onClick: (event) => {
      onClick?.(event);
      event.preventDefault();
      if (navigationStarted) {
        assert.notEqual(document.body.style.position, "fixed", "Navigation starts after body unlock");
        window.scrollTo({ top: 900, left: 0 });
      }
    },
  }, children),
};
let pathname = "/locations/sarasota/roof-repair";
mocks["next/navigation"] = { usePathname: () => pathname };
mocks["next/image"] = { __esModule: true, default: () => null };
mocks["@/components/media/StaticMediaProvider"] = {
  __esModule: true,
  default: ({ decorative, ...props }) => React.createElement("img", { ...props, alt: decorative ? "" : props.alt }),
};

// jsdom has no layout or native modal top layer. Model only those browser seams;
// the real component owns state, events, focus cycling, cleanup and route data.
Object.defineProperty(HTMLElement.prototype, "getClientRects", { configurable: true, value() { return this.isConnected ? [{}] : []; } });
let modalCalls = 0;
window.HTMLDialogElement.prototype.showModal = function () { modalCalls++; this.open = true; };
window.HTMLDialogElement.prototype.close = function () { this.open = false; };
let scrollY = 230;
Object.defineProperty(window, "scrollY", { configurable: true, get: () => scrollY });
window.scrollTo = ({ top = 0, left = 0 }) => { scrollY = top; navigationScroll.push({ top, left }); };
let wide = false;
const mediaListeners = new Set();
window.matchMedia = () => ({
  get matches() { return wide; },
  addEventListener: (_type, listener) => mediaListeners.add(listener),
  removeEventListener: (_type, listener) => mediaListeners.delete(listener),
});
const { NAV_MAIN } = load("lib/routes.ts");
const { MobileMenu } = load("components/global-nav/header/MobileMenu.tsx");
const props = { navigation: [...NAV_MAIN], pathname, homeHref: "/locations/sarasota", phoneDisplay: "(941) 555-0123", brandName: "Synthetic Roofing", logoSrc: "/primary-logo.svg", logoAlt: "Synthetic primary logo", transparent: false };
const dialog = () => document.querySelector("dialog");
const button = (text) => [...document.querySelectorAll("button")].find((node) => node.textContent.trim() === text);
const closeButton = () => document.querySelector('[aria-label="Close menu"]');
const key = async (element, value, shiftKey = false) => act(async () => element.dispatchEvent(new KeyboardEvent("keydown", { key: value, shiftKey, bubbles: true, cancelable: true })));
let checks = 0;
const pass = (name) => { checks++; console.log(`PASS ${name}`); };

try {
  await mount(MobileMenu, props);
  document.body.style.setProperty("padding-right", "5px", "important");
  document.documentElement.style.setProperty("--scroll-lock-offset", "7px");
  document.documentElement.dataset.scrollLock = "previous";
  const opener = button("Menu");
  await click(opener);
  assert.equal(modalCalls, 1);
  assert.equal(dialog().open, true);
  assert.equal(dialog().getAttribute("aria-modal"), "true");
  assert.equal(document.activeElement, closeButton());
  assert.equal(document.body.style.position, "fixed");
  assert.equal(document.querySelector('#mobile-nav-content a[href="/locations/sarasota"]').textContent, "Home");
  const logo = document.querySelector('dialog a[aria-label="Synthetic Roofing home"]');
  assert.equal(logo.getAttribute("href"), "/locations/sarasota");
  assert.equal(logo.querySelector("img").getAttribute("src"), "/primary-logo.svg");
  assert.equal(dialog().getAttribute("aria-labelledby"), "mobile-nav-title");
  assert.equal(computeAccessibleName(dialog()), "Menu");
  assert.equal(document.querySelector('dialog footer a[href="/contact-us"]').textContent.trim(), props.phoneDisplay);
  assert.match(dialog().textContent, /\(941\) 555-0123/);
  const allRoutes = new Set([...dialog().querySelectorAll("a")].map((node) => node.getAttribute("href")));
  assert.deepEqual([...document.querySelectorAll('#mobile-nav-content > div > ul > li')].map((item) => item.textContent.trim()), [
    "Home", "About", "Roofing Services", "Project Gallery", "Resources", "Financing", "Contact",
  ]);
  assert.equal(document.querySelectorAll('#mobile-nav-content a[href="/project"]').length, 1);
  for (const group of ["Roofing Services", "Resources"]) {
    document.getElementById("mobile-nav-content").scrollTop = 72;
    await click(button(group));
    assert.equal(document.activeElement.id, "mobile-nav-title");
    assert.equal(document.activeElement.textContent, group);
    [...dialog().querySelectorAll("a")].forEach((node) => allRoutes.add(node.getAttribute("href")));
    await click(button("Back"));
    assert.equal(document.activeElement, button(group));
    assert.equal(document.getElementById("mobile-nav-content").scrollTop, 72);
  }
  assert.equal(allRoutes.size, 15);
  for (const item of NAV_MAIN.flatMap((item) => item.children ?? [item])) assert.ok(allRoutes.has(item.href), item.href);
  pass("Published navigation coverage, scoped home/contact actions, drilldown and Back focus/scroll");

  const controls = [...dialog().querySelectorAll("button, a")];
  controls.at(-1).focus();
  await key(controls.at(-1), "Tab");
  assert.equal(document.activeElement, controls[0]);
  await key(controls[0], "Tab", true);
  assert.equal(document.activeElement, controls.at(-1));
  let backgroundEscape = 0;
  const backgroundListener = () => { backgroundEscape++; };
  window.addEventListener("keydown", backgroundListener);
  await key(closeButton(), "Escape");
  window.removeEventListener("keydown", backgroundListener);
  assert.equal(backgroundEscape, 0, "Escape must not reach background popup handlers");
  assert.equal(dialog(), null);
  assert.equal(document.activeElement, opener);
  assert.equal(scrollY, 230);
  assert.equal(document.body.style.getPropertyValue("padding-right"), "5px");
  assert.equal(document.body.style.getPropertyPriority("padding-right"), "important");
  assert.equal(document.documentElement.dataset.scrollLock, "previous");
  assert.equal(document.documentElement.style.getPropertyValue("--scroll-lock-offset"), "7px");
  pass("Tab boundaries, isolated Escape, opener/scroll restoration and previous styles");

  await click(opener);
  await click(button("Roofing Services"));
  navigationStarted = true;
  await click(document.querySelector('dialog a[href="/roof-repair"]'));
  navigationStarted = false;
  assert.equal(dialog(), null);
  assert.equal(scrollY, 900, "No deferred cleanup may overwrite destination scroll");
  await act(async () => new Promise((resolve) => setTimeout(resolve, 25)));
  assert.equal(scrollY, 900);
  await click(opener);
  assert.equal(document.getElementById("mobile-nav-title").textContent, "Menu");
  const callsBeforePop = navigationScroll.length;
  window.history.pushState({}, "", "/destination");
  await act(async () => window.dispatchEvent(new Event("popstate")));
  assert.equal(dialog(), null);
  assert.equal(navigationScroll.length, callsBeforePop, "History change must not restore old-page scroll");
  pass("Route activation releases before navigation; reopening resets; history keeps destination scroll");

  await click(opener);
  await act(async () => { wide = true; mediaListeners.forEach((listener) => listener()); });
  assert.equal(dialog(), null);
  assert.equal(document.body.style.position, "");
  assert.equal(mediaListeners.size, 0);
  wide = false;
  await click(opener);
  await act(async () => dialog().dispatchEvent(new Event("cancel", { cancelable: true })));
  assert.equal(dialog(), null);
  await click(opener);
  const callsBeforeUnmount = navigationScroll.length;
  window.history.pushState({}, "", "/another-destination");
  await clean();
  assert.equal(navigationScroll.length, callsBeforeUnmount);
  assert.equal(document.body.style.position, "");
  assert.equal(mediaListeners.size, 0);
  pass("Desktop breakpoint, native cancel and route-unmount cleanup");

  await mount(MobileMenu, props);
  for (const href of ["/instant-quote", "/contact-us"]) {
    await click(button("Menu"));
    const action = document.querySelector(`dialog footer a[href="${href}"]`);
    assert.ok(action);
    navigationStarted = true;
    await click(action);
    navigationStarted = false;
    assert.equal(dialog(), null, `${href} dismisses the modal before navigation`);
    assert.equal(scrollY, 900);
  }
  pass("Real shared QuickQuote CTA and footer contact link release the modal before route navigation");

  const nested = [{ label: "Section", href: "/section", children: [{ label: "Nested", href: "/nested", children: [{ label: "Leaf", href: "/leaf" }] }] }];
  await mount(MobileMenu, { ...props, navigation: nested, pathname: "/leaf" });
  await click(button("Menu"));
  await click(button("Section"));
  assert.ok(document.querySelector('dialog a[href="/section"]'));
  await click(button("Nested"));
  assert.ok(document.querySelector('dialog a[href="/nested"]'));
  assert.equal(document.querySelector('dialog a[href="/leaf"]').getAttribute("aria-current"), "page");
  await click(button("Back"));
  assert.equal(document.activeElement, button("Nested"));
  await click(button("Back"));
  assert.equal(document.activeElement, button("Section"));
  pass("Arbitrary CMS depth, parent overview links and current-page state");

  await clean();
  globalThis.MutationObserver = window.MutationObserver;
  globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
  globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
  const { NavMenu } = load("components/global-nav/header/NavMenu.tsx");
  const duplicateKeyWarnings = [];
  const originalConsoleError = console.error;
  console.error = (...args) => {
    if (String(args[0]).includes("same key")) duplicateKeyWarnings.push(args.map(String).join(" "));
    else originalConsoleError(...args);
  };
  try {
    pathname = "/";
    window.history.replaceState({}, "", pathname);
    await mount(NavMenu, { ...props, transparent: false });
    await click(button("Menu"));
    pathname = "/roof-repair";
    window.history.pushState({}, "", pathname);
    await fixture.render(NavMenu, { ...props, transparent: false });
    assert.equal(dialog(), null, "A route change must dismiss the old mobile dialog");
    assert.equal(document.body.style.position, "", "Route transition releases body scroll");
    assert.equal(document.querySelectorAll('[aria-haspopup="dialog"]').length, 1, "Only one mobile trigger survives the route transition");
    assert.deepEqual(duplicateKeyWarnings, [], "Desktop and mobile siblings must not reuse a route key");
    assert.equal(document.querySelectorAll('nav > ul').length, 1, "Only one desktop menu survives the route transition");
  } finally {
    console.error = originalConsoleError;
  }
  pass("Distinct desktop/mobile identity and route-transition cleanup without React key warnings");

  await clean();
  pathname = "/fixture";
  globalThis.MutationObserver = window.MutationObserver;
  globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
  globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
  const Popup = load("components/lead-capture/special-offer/SpecialOfferPopup.tsx").default;
  const nativeMenu = document.createElement("dialog");
  nativeMenu.setAttribute("open", ""); nativeMenu.setAttribute("aria-modal", "true");
  // Mount popup first; its existing timer fires only after the synthetic menu exists.
  await mount(Popup, { offer: { slug: "synthetic-offer", title: "Synthetic offer", introduction: "Test only.", ctaLabel: "Learn more", ctaHref: "/offer", status: "published" } });
  document.body.appendChild(nativeMenu);
  await act(async () => { window.dispatchEvent(new Event("load")); await new Promise((resolve) => setTimeout(resolve, 380)); });
  assert.equal(document.querySelector('[aria-label="Close special offer"]'), null);
  assert.equal(document.body.style.position, "");
  nativeMenu.remove();
  await act(async () => new Promise((resolve) => setTimeout(resolve, 380)));
  assert.ok(document.querySelector('[aria-label="Close special offer"]'));
  pass("Timed offer waits for modal close and remains eligible afterward");
} finally {
  await close();
}
console.log(`Verified ${checks} mobile-navigation behavior groups. Native dialog isolation and visual layout still require browser/device testing.`);
