import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { JSDOM } from 'jsdom';
import { computeAccessibleName } from 'dom-accessibility-api';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const React = require('react');
const { act } = React;
const { createRoot, hydrateRoot } = require('react-dom/client');
const { renderToStaticMarkup, renderToString } = require('react-dom/server');
const dom = new JSDOM('<div id="root"></div>', { url: 'https://review.test/', pretendToBeVisual: true });
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent']) globalThis[key] = dom.window[key];
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.cancelAnimationFrame = clearTimeout;
window.scrollTo = () => {};
let reducedMotion = false;
const mediaListeners = new Set();
window.matchMedia = () => ({
  get matches() { return reducedMotion; },
  addEventListener(_event, listener) { mediaListeners.add(listener); },
  removeEventListener(_event, listener) { mediaListeners.delete(listener); },
});

// Mock only browser-layout/Next/CMS boundaries; render and hydrate the actual review components.
let overflow = true;
let failCarouselInit = false;
let failCarouselActivation = false;
const carousels = [];
const plugins = [];
const requests = [];
globalThis.fetch = async (...args) => { requests.push(args); throw new Error('Unexpected network request'); };
const cmsCalls = [];
const googleReviews = [
  { author_name: 'Synthetic older', text: 'Old Google fixture.', rating: 5, time: 1000 },
  { author_name: 'Synthetic newest', text: 'New Google fixture.', rating: 5, time: 2000 },
];
function autoScroll(options) {
  const plugin = { options, plays: 0, stops: 0, playing: false,
    play() { this.plays++; this.playing = true; }, stop() { this.stops++; this.playing = false; } };
  plugins.push(plugin);
  return plugin;
}
function embla(viewport, options) {
  if (failCarouselInit) throw new Error('Synthetic layout failure');
  const listeners = new Map();
  const api = { options, destroyed: false, next: [], previous: [],
    canScrollNext: () => overflow, canScrollPrev: () => overflow,
    on(event, callback) { listeners.set(event, callback); return api; },
    emit(event) { listeners.get(event)?.(); },
    reInit(nextOptions) {
      this.options = { ...this.options, ...nextOptions };
      if (failCarouselActivation) {
        viewport.firstElementChild.style.transform = 'translate3d(-300px, 0px, 0px)';
        viewport.firstElementChild.firstElementChild.style.transform = 'translate3d(800px, 0px, 0px)';
        throw new Error('Synthetic failure after DOM mutation');
      }
      this.emit('reInit');
    },
    scrollNext(jump) { this.next.push(jump); }, scrollPrev(jump) { this.previous.push(jump); },
    destroy() { this.destroyed = true; },
  };
  carousels.push(api);
  return api;
}
const modules = new Map();
function loadSource(filename) {
  if (modules.has(filename)) return modules.get(filename).exports;
  const loaded = { exports: {} };
  modules.set(filename, loaded);
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true }, fileName: filename,
  }).outputText;
  const localRequire = id => {
    if (id === 'next/image') return function FixtureImage(props) {
      const attributes = { ...props }; delete attributes.fill; delete attributes.priority;
      return React.createElement('img', attributes);
    };
    if (id === 'next/link') return function FixtureLink(props) {
      const attributes = { ...props }; delete attributes.prefetch;
      return React.createElement('a', attributes);
    };
    if (id === 'embla-carousel') return embla;
    if (id === 'embla-carousel-auto-scroll') return autoScroll;
    if (id === '@/lib/content/static-media') return {
      staticImage: () => ({ url: 'https://images.test/google-logo', description: 'Google logo', type: 'image/webp', width: 40, height: 40, focalPoint: null }),
    };
    if (id === '@/lib/content/directus-reviews') return {
      DEFAULT_GOOGLE_BUSINESS_PROFILE_URL: 'https://google.test/profile',
      getGoogleReviews: async () => { cmsCalls.push('reviews'); return googleReviews; },
      getReviewsCarouselSettings: async () => { cmsCalls.push('settings'); return { limit: 20, gbpProfileLink: 'https://google.test/profile' }; },
    };
    if (id === 'server-only' || id.includes('directus-')) throw new Error(`Unexpected server import: ${id}`);
    if (id.startsWith('@/') || id.startsWith('.')) {
      const base = id.startsWith('@/') ? resolve(root, id.slice(2)) : resolve(dirname(filename), id);
      const candidate = [base, `${base}.ts`, `${base}.tsx`].find(existsSync);
      assert.ok(candidate, `Module exists: ${id}`);
      return loadSource(candidate);
    }
    return require(id);
  };
  new Function('require', 'module', 'exports', source)(localRequire, loaded, loaded.exports);
  return loaded.exports;
}
const LocationCarousel = loadSource(resolve(root, 'components/reviews-widget/LocationReviewsCarousel.tsx')).default;
const GoogleCarousel = loadSource(resolve(root, 'components/reviews-widget/ReviewsCarousel.tsx')).default;
const Slider = loadSource(resolve(root, 'components/reviews-widget/ReviewsSlider.tsx')).default;
const { reviewDate, safeReviewUrl } = loadSource(resolve(root, 'components/reviews-widget/review-presentation.ts'));
const locationReview = (id, changes = {}) => ({ id, authorName: `Synthetic ${id}`, areaName: 'Fixture City', text: `Review ${id}.`, rating: 5, date: '2026-09-17', url: `https://source.test/${id}`, ...changes });
const displayReview = (id, changes = {}) => ({ id, authorName: `Synthetic ${id}`, areaName: 'Fixture City', text: `Review ${id}.`, rating: 5, ...reviewDate('2026-09-17'), sourceUrl: `https://source.test/${id}`, sourceLabel: 'Read original review', ...changes });
const staticDocument = element => new JSDOM(renderToStaticMarkup(element)).window.document;
const element = React.createElement;
let checks = 0;
async function check(name, callback) {
  try { await callback(); checks++; } catch (error) { error.message = `${name}: ${error.message}`; throw error; }
}
let reactRoot;
async function mount(component, props) {
  await cleanup();
  reactRoot = createRoot(document.getElementById('root'));
  await act(async () => { reactRoot.render(element(component, props)); });
}
async function cleanup() {
  if (reactRoot) await act(async () => { reactRoot.unmount(); });
  reactRoot = null;
  document.body.innerHTML = '<div id="root"></div>';
}
const click = async node => {
  assert.ok(node, 'Click target exists');
  await act(async () => { node.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};
const key = async (value, options = {}) => {
  const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...options });
  await act(async () => { document.activeElement.dispatchEvent(event); });
  return event;
};
const button = label => document.querySelector(`button[aria-label="${label}"]`);
const reviewTrigger = author => [...document.querySelectorAll('button[aria-haspopup="dialog"]')]
  .find(node => computeAccessibleName(node).includes(author));
const cards = (doc = document) => [...doc.querySelectorAll('[aria-roledescription="slide"]')];

try {
  await check('location rendering preserves all supplied records and order without network, Google claims, or nearby categories', () => {
    const reviews = Array.from({ length: 9 }, (_, index) => locationReview(`review-${8 - index}`, { areaName: index === 8 ? 'Second City' : 'Fixture City' }));
    const doc = staticDocument(element(LocationCarousel, { reviews }));
    assert.equal(cards(doc).length, reviews.length);
    cards(doc).forEach((card, index) => assert.ok(card.textContent.includes(reviews[index].authorName)));
    assert.equal(doc.querySelectorAll('[data-reviews-carousel]').length, 1);
    assert.match(doc.body.textContent, /Second City/);
    assert.doesNotMatch(doc.body.textContent, /Google|automatically|nearby/i);
    assert.equal(doc.querySelectorAll('img, script[type="application/ld+json"]').length, 0);
    assert.equal(cmsCalls.length, 0);
    assert.equal(requests.length, 0);
  });
  await check('empty location reviews stay absent and never fall back to Google', () => {
    const doc = staticDocument(element(LocationCarousel, { reviews: [] }));
    assert.equal(doc.body.textContent, '');
    assert.equal(doc.querySelector('[data-reviews-carousel]'), null);
    assert.equal(cmsCalls.length, 0);
  });
  await check('source URLs, unknown dates and plain review text retain safe, truthful display', async () => {
    const reviews = [
      locationReview('unknown', { date: null, url: null, text: '<img src=x onerror=unsafe()>' }),
      locationReview('invalid', { date: 'invalid', url: 'javascript:alert(1)' }),
      locationReview('valid'),
    ];
    const doc = staticDocument(element(LocationCarousel, { reviews }));
    assert.equal(doc.querySelectorAll('time').length, 1);
    assert.equal(doc.querySelector('time').textContent, 'September 17, 2026');
    assert.equal(doc.querySelector('time').getAttribute('datetime'), '2026-09-17T00:00:00.000Z');
    assert.equal(doc.querySelectorAll('img').length, 0);
    assert.ok(cards(doc)[0].textContent.includes('<img src=x onerror=unsafe()>'));
    assert.equal(safeReviewUrl('data:text/html,unsafe'), null);
    assert.equal(safeReviewUrl('//source.test/path'), null);
    await mount(LocationCarousel, { reviews });
    for (const [index, review] of reviews.entries()) {
      await click(reviewTrigger(review.authorName));
      const links = [...document.querySelectorAll('[role="dialog"] a')].map(node => node.href);
      assert.deepEqual(links, index === 2 ? ['https://source.test/valid'] : []);
      await key('Escape');
    }
  });
  await check('date rendering is stable in non-UTC environments and never manufactures a missing date', () => {
    const previousTZ = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    try {
      assert.equal(reviewDate('2026-09-17').dateLabel, 'September 17, 2026');
      assert.deepEqual(reviewDate(null), { dateTime: null, dateLabel: null });
      assert.deepEqual(reviewDate('invalid'), { dateTime: null, dateLabel: null });
    } finally {
      if (previousTZ === undefined) delete process.env.TZ; else process.env.TZ = previousTZ;
    }
  });
  await check('several server-rendered views each contain one native row with disabled modal buttons', () => {
    const doc = staticDocument(element('div', null,
      element(LocationCarousel, { reviews: [locationReview('one')] }),
      element(LocationCarousel, { reviews: [locationReview('two')] })));
    assert.equal(doc.querySelectorAll('[data-reviews-fallback]').length, 0);
    assert.equal(doc.querySelectorAll('[data-review-viewport]').length, 2);
    assert.equal(cards(doc).length, 2);
    for (const viewport of doc.querySelectorAll('[data-review-viewport]')) {
      assert.ok(viewport.classList.contains('overflow-x-auto'));
      assert.equal(viewport.tabIndex, 0);
      assert.equal(viewport.querySelector('button').disabled, true);
    }
  });
  await check('Google wrapper preserves its feed, newest-first order, limit and Google attribution', async () => {
    const doc = staticDocument(await GoogleCarousel({ limit: 1 }));
    assert.deepEqual(cmsCalls, ['settings', 'reviews']);
    assert.equal(cards(doc).length, 1);
    assert.match(cards(doc)[0].textContent, /Synthetic newest/);
    assert.match(doc.body.textContent, /official API/);
    assert.ok(doc.querySelector('img[alt="Google logo"]'));
    const before = cmsCalls.length;
    assert.equal(await GoogleCarousel({ reviews: [] }), null);
    assert.deepEqual(cmsCalls.slice(before), ['settings']);
  });
  await check('server excerpts hydrate in the same nodes without a duplicate tree or interaction gate', async () => {
    await cleanup();
    const reviews = [locationReview('long', { text: 'Full server review '.repeat(30) }), locationReview('second')];
    const component = element(LocationCarousel, { reviews });
    const container = document.getElementById('root');
    container.innerHTML = renderToString(component);
    const beforeCards = cards();
    const beforeButtons = beforeCards.map(card => card.querySelector('button'));
    const viewport = document.querySelector('[data-review-viewport]');
    assert.ok(beforeCards[0].textContent.includes(reviews[0].text.slice(0, 250)));
    assert.ok(!container.textContent.includes(reviews[0].text));
    assert.ok(beforeButtons.every(node => node.disabled));
    assert.ok(viewport.classList.contains('overflow-x-auto'));
    viewport.focus();
    viewport.scrollLeft = 300;
    beforeCards.forEach((node, index) => Object.defineProperty(node, 'offsetLeft', { configurable: true, value: index * 300 }));
    const errors = [];
    await act(async () => {
      reactRoot = hydrateRoot(container, component, { onRecoverableError: error => errors.push(error.message) });
    });
    assert.deepEqual(errors, []);
    assert.equal(cards().length, beforeCards.length);
    cards().forEach((card, index) => {
      assert.strictEqual(card, beforeCards[index], 'Hydration preserves each existing card node');
      assert.strictEqual(card.querySelector('button'), beforeButtons[index], 'Hydration preserves each existing button node');
    });
    assert.ok(beforeButtons.every(node => !node.disabled));
    assert.equal(document.activeElement, viewport);
    assert.equal(plugins.at(-1).playing, false, 'Pre-hydration focus must still pause movement');
    assert.equal(carousels.at(-1).options.startIndex, 1, 'Preserve the natively scrolled card');
    assert.equal(document.querySelectorAll('[data-review-viewport]').length, 1);
    assert.equal(document.querySelector('[data-reviews-fallback]'), null);
    assert.equal(viewport.dataset.reviewEnhanced, 'true');
    assert.equal(button('Previous reviews'), null);
    assert.equal(button('Next reviews'), null);
  });
  for (const failure of ['constructor', 'activation']) {
    await check(`${failure} failure retains native scrolling and hydrated modal behavior`, async () => {
      failCarouselInit = failure === 'constructor';
      failCarouselActivation = failure === 'activation';
      await mount(LocationCarousel, { reviews: [locationReview('failure')] });
      const viewport = document.querySelector('[data-review-viewport]');
      assert.ok(viewport.classList.contains('overflow-x-auto'));
      assert.equal(viewport.tabIndex, 0);
      assert.equal(viewport.dataset.reviewEnhanced, undefined);
      assert.equal(viewport.firstElementChild.style.transform, '');
      assert.equal(cards()[0].style.transform, '');
      if (failure === 'activation') assert.equal(carousels.at(-1).destroyed, true);
      assert.equal(button('Pause automatic scrolling'), null);
      const trigger = reviewTrigger('Synthetic failure');
      assert.equal(trigger.disabled, false);
      await click(trigger);
      assert.equal(document.querySelector('[role="dialog"] blockquote').textContent, 'Review failure.');
      assert.equal(document.querySelector('[role="dialog"] a').href, 'https://source.test/failure');
      await key('Escape');
      failCarouselInit = false;
      failCarouselActivation = false;
    });
  }
  await check('independent instances and replacement review sets clean up without retaining stale modal state', async () => {
    const pair = () => element('div', null,
      element(LocationCarousel, { reviews: [locationReview('first')] }),
      element(LocationCarousel, { reviews: [locationReview('second')] }));
    await mount(pair, {});
    const instances = carousels.slice(-2);
    assert.equal(cards().length, 2);
    await click(reviewTrigger('Synthetic second'));
    assert.match(document.querySelector('[role="dialog"] h3').textContent, /Synthetic second/);
    await key('Escape');
    await cleanup();
    assert.ok(instances.every(instance => instance.destroyed));
    assert.equal(mediaListeners.size, 0);
    await mount(LocationCarousel, { reviews: [locationReview('before')] });
    const firstInstance = carousels.at(-1);
    await click(reviewTrigger('Synthetic before'));
    await act(async () => { reactRoot.render(element(LocationCarousel, { reviews: [locationReview('after')] })); });
    assert.equal(firstInstance.destroyed, true);
    assert.equal(document.querySelector('[role="dialog"]'), null);
    assert.ok(reviewTrigger('Synthetic after'));
    assert.equal(cards().length, 1);
  });
  await check('one card or a non-overflowing group stays stationary without cloned cards or empty controls', async () => {
    overflow = false;
    await mount(Slider, { reviews: [displayReview('one')] });
    assert.equal(document.querySelectorAll('[aria-roledescription="slide"]').length, 1);
    assert.equal(document.querySelector('[aria-label="Review carousel controls"]'), null);
    assert.equal(button('Pause automatic scrolling'), null);
    assert.equal(plugins.at(-1).plays, 0);
    assert.equal(carousels.at(-1).options.loop, false);
    await mount(Slider, { reviews: [displayReview('one'), displayReview('two')] });
    assert.equal(document.querySelectorAll('[aria-roledescription="slide"]').length, 2);
    assert.equal(plugins.at(-1).plays, 0);
    overflow = true;
  });
  await check('reduced motion disables autoplay and the pause toggle while keeping drag and modal navigation', async () => {
    reducedMotion = true;
    await mount(Slider, { reviews: [displayReview('one'), displayReview('two')] });
    assert.equal(plugins.at(-1).plays, 0);
    assert.equal(button('Pause automatic scrolling'), null);
    assert.equal(carousels.at(-1).options.breakpoints['(prefers-reduced-motion: reduce)'].duration, 0);
    assert.equal(carousels.at(-1).options.dragFree, true);
    await click(reviewTrigger('Synthetic one'));
    await click(button('Next review'));
    assert.match(document.querySelector('[role="dialog"] h3').textContent, /Synthetic two/);
    await key('Escape');
    reducedMotion = false;
  });
  await check('autoplay can be paused deliberately, pauses for hover/focus, and follows live motion preference changes', async () => {
    await mount(Slider, { reviews: [displayReview('one'), displayReview('two')] });
    const plugin = plugins.at(-1);
    assert.equal(plugin.playing, true);
    await click(button('Pause automatic scrolling'));
    assert.equal(plugin.playing, false);
    await click(button('Resume automatic scrolling'));
    assert.equal(plugin.playing, true);
    await act(async () => { plugin.stop(); carousels.at(-1).emit('reInit'); });
    assert.equal(plugin.playing, true, 'Resize resumes automatic motion only when still enabled');
    const region = document.querySelector('[aria-roledescription="carousel"]');
    await act(async () => { region.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body })); });
    assert.equal(plugin.playing, false);
    await act(async () => { region.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body })); });
    assert.equal(plugin.playing, true);
    await act(async () => { reviewTrigger('Synthetic one').focus(); });
    assert.equal(plugin.playing, false);
    await act(async () => { reviewTrigger('Synthetic one').blur(); });
    assert.equal(plugin.playing, true);
    await act(async () => { reducedMotion = true; mediaListeners.forEach(listener => listener()); });
    assert.equal(plugin.playing, false);
    await act(async () => { carousels.at(-1).emit('reInit'); });
    assert.equal(plugin.playing, false, 'Resize cannot override the reduced-motion preference');
    reducedMotion = false;
  });
  await check('explicit Resume works while its button retains focus and the next focus entry pauses again', async () => {
    await mount(Slider, { reviews: [displayReview('one'), displayReview('two')] });
    const plugin = plugins.at(-1);
    const control = button('Pause automatic scrolling');
    await act(async () => { control.focus(); });
    assert.equal(plugin.playing, false, 'Receiving focus pauses automatic scrolling');
    await click(control);
    assert.equal(control, button('Resume automatic scrolling'));
    await click(control);
    assert.equal(document.activeElement, control, 'Resume must not blur or move keyboard focus');
    assert.equal(plugin.playing, true, 'Explicit Resume overrides the current focus pause');
    await act(async () => { reviewTrigger('Synthetic one').focus(); });
    assert.equal(plugin.playing, false, 'Moving focus to another carousel control pauses again');
    await act(async () => { reviewTrigger('Synthetic one').blur(); });
    assert.equal(plugin.playing, true);
    await act(async () => { control.focus(); });
    assert.equal(plugin.playing, false, 'Returning focus to the rotation control creates a fresh pause');
  });
  await check('dragging stops autoplay until explicit Resume, without directional carousel controls', async () => {
    await mount(Slider, { reviews: [displayReview('one'), displayReview('two')] });
    const plugin = plugins.at(-1);
    await act(async () => { carousels.at(-1).emit('pointerDown'); });
    assert.equal(plugin.playing, false);
    assert.ok(button('Resume automatic scrolling'));
    await act(async () => { carousels.at(-1).emit('reInit'); });
    assert.equal(plugin.playing, false, 'Resize does not override deliberate drag pause');
    await click(button('Resume automatic scrolling'));
    assert.equal(plugin.playing, true);
    assert.equal(button('Previous reviews'), null);
    assert.equal(button('Next reviews'), null);
    assert.equal(button('Pause automatic scrolling').title, 'Pause automatic scrolling');
  });
  await check('full review modal contains keyboard focus, supports navigation, and restores trigger focus/body state', async () => {
    document.body.style.overflow = 'clip';
    await mount(Slider, { reviews: [displayReview('one', { text: 'Full review '.repeat(40) }), displayReview('two')] });
    const trigger = reviewTrigger('Synthetic one');
    const name = computeAccessibleName(trigger);
    assert.ok(name.includes('Full review '.repeat(40).slice(0, 250).trim()), 'Review name includes its displayed excerpt');
    assert.ok(name.endsWith('Open full review'), 'Review action supplements its visible text');
    await act(async () => { trigger.focus(); });
    await click(trigger);
    const dialog = document.querySelector('[role="dialog"]');
    assert.ok(dialog);
    assert.equal(document.activeElement, button('Close review'));
    assert.equal(dialog.querySelector('blockquote').textContent, 'Full review '.repeat(40));
    assert.equal(plugins.at(-1).playing, false);
    assert.equal(document.body.style.overflow, 'hidden');
    await act(async () => { button('Next review').focus(); });
    assert.equal((await key('Tab')).defaultPrevented, true);
    assert.equal(document.activeElement, button('Close review'));
    assert.equal((await key('Tab', { shiftKey: true })).defaultPrevented, true);
    assert.equal(document.activeElement, button('Next review'));
    await key('ArrowRight');
    assert.match(dialog.querySelector('h3').textContent, /Synthetic two/);
    await key('Escape');
    assert.equal(document.querySelector('[role="dialog"]'), null);
    assert.equal(document.activeElement, trigger);
    assert.equal(document.body.style.overflow, 'clip');
    document.body.style.overflow = '';
  });
  await check('review modal restores an existing scroll lock and compensation after repeated opens', async () => {
    document.body.style.position='fixed'; document.body.style.top='-120px'; document.body.style.paddingRight='7px';
    document.documentElement.dataset.scrollLock='outer'; document.documentElement.style.setProperty('--scroll-lock-offset','7px');
    await mount(Slider,{reviews:[displayReview('nested')]});
    const trigger=reviewTrigger('Synthetic nested');
    for(let n=0;n<2;n++) {
      await click(trigger);
      assert.equal(document.body.style.position,'fixed');
      assert.equal(document.documentElement.dataset.scrollLock,'true');
      await key('Escape');
      assert.equal(document.body.style.position,'fixed'); assert.equal(document.body.style.top,'-120px');
      assert.equal(document.body.style.paddingRight,'7px');
      assert.equal(document.documentElement.dataset.scrollLock,'outer');
      assert.equal(document.documentElement.style.getPropertyValue('--scroll-lock-offset'),'7px');
      assert.equal(document.activeElement,trigger);
    }
    document.body.style.position=''; document.body.style.top=''; document.body.style.paddingRight='';
    delete document.documentElement.dataset.scrollLock; document.documentElement.style.removeProperty('--scroll-lock-offset');
  });
  assert.equal(requests.length, 0, 'No carousel test makes a network request');
  process.stdout.write(`${checks} review carousel fixtures passed.\n`);
} finally {
  await cleanup();
  dom.window.close();
}
