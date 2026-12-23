import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { computeAccessibleName } from 'dom-accessibility-api';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const React = require('react');
const h = React.createElement;
const { renderToStaticMarkup } = require('react-dom/server');
const { act } = React;
const { createRoot } = require('react-dom/client');
const settings = { phone: '(555) 010-1234', phoneHref: 'tel:+15550101234', brandName: 'SonShine Roofing' };
const modules = new Map();

// Render real components. Stub only Next/CMS and unrelated lead-form/clock boundaries.
function loadSource(filename) {
  if (modules.has(filename)) return modules.get(filename).exports;
  const loaded = { exports: {} };
  modules.set(filename, loaded);
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    fileName: filename,
  }).outputText;
  const localRequire = id => {
    if (id === 'next/dynamic') return () => () => null;
    if (id === 'next/link') return function FixtureLink({ href, ...props }) {
      for (const name of ['prefetch', 'replace', 'scroll', 'shallow', 'locale']) delete props[name];
      return h('a', { ...props, href: typeof href === 'object' ? href.pathname : href });
    };
    if (id === '@/components/media/StaticImage') return () => null;
    if (id === 'next/image') return function FixtureImage(props) {
      const attributes = { ...props };
      delete attributes.fill; delete attributes.priority;
      return h('img', attributes);
    };
    if (id.endsWith('.module.css')) return new Proxy({}, { get: (_target, key) => key === '__esModule' ? false : key });
    if (id === '@/lib/content/site-settings-context') return { useSiteSettings: () => settings };
    if (id === '@/lib/content/directus-site') return { getSiteSettings: async () => settings };
    if (id === '@/lib/content/directus-reviews') return {
      DEFAULT_GOOGLE_BUSINESS_PROFILE_URL: 'https://reviews.test/profile',
      getReviewsCarouselSettings: async () => ({ gbpProfileLink: 'https://reviews.test/profile' }),
    };
    if (id === '@/lib/content/static-media') return {
      staticImage: () => ({ url: 'https://images.test/badge.png', description: 'Fixture certification', width: 100, height: 100 }),
    };
    if (id === '@/components/lead-capture/lead-form/EstimateRequestForm') return () => null;
    if (id === '@/components/lead-capture/lead-form/EstimateRequestFormSkeleton') return () => null;
    if (id === '../utils/OpenOrClosed' || id === '../utils/CopyButton') return () => null;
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
const load = path => loadSource(resolve(root, path)).default;
const SmartLink = load('components/utils/SmartLink.tsx');
const documentFor = element => new JSDOM(renderToStaticMarkup(element)).window.document;
const normalized = text => text.replace(/\s+/g, ' ').trim().toLowerCase();
function assertNameIncludes(control, label) {
  assert.ok(control, 'Control exists');
  const name = computeAccessibleName(control);
  assert.ok(name.trim(), 'Control has a meaningful accessible name');
  assert.ok(normalized(name).includes(normalized(label)), `Name ${JSON.stringify(name)} must include ${JSON.stringify(label)}`);
}
const icon = () => h('svg', { 'aria-hidden': true }, h('title', null, 'Decorative arrow'));
function ChildLabel() { return h('span', null, 'Contact us'); }

for (const [branch, href] of [['internal', '/contact-us'], ['external', 'https://example.test/contact']]) {
  for (const [shape, child] of [
    ['string', 'Contact us'],
    ['nested span', h('span', null, 'Contact us')],
    ['icon and text', [h('svg', { 'aria-hidden': true, key: 'icon' }), 'Contact us']],
    ['fragment', h(React.Fragment, null, icon(), h('strong', null, 'Contact us'))],
    ['component', h(ChildLabel)],
  ]) {
    test(`${branch} ${shape} uses rendered contents even with a different title`, () => {
      const link = documentFor(h(SmartLink, { href, title: 'Get in touch' }, child)).querySelector('a');
      assert.equal(computeAccessibleName(link), 'Contact us');
      assert.equal(link.getAttribute('aria-label'), null);
      assert.equal(link.title, 'Get in touch');
    });
  }
  test(`${branch} nested text without a title does not inherit the destination`, () => {
    const link = documentFor(h(SmartLink, { href }, h('span', null, 'Contact us'))).querySelector('a');
    assert.equal(computeAccessibleName(link), 'Contact us');
    assert.equal(link.getAttribute('aria-label'), null);
  });
  test(`${branch} keeps explicit icon names and referenced names`, () => {
    const doc = documentFor(h('div', null,
      h('span', { id: 'label' }, 'Contact us'),
      h(SmartLink, { href, 'aria-label': 'Contact us' }, icon()),
      h(SmartLink, { href, 'aria-labelledby': 'label', 'aria-label': 'Secondary fallback' }, icon()),
      h(SmartLink, { href }, icon(), h('span', { className: 'sr-only' }, 'Contact us')),
    ));
    for (const link of doc.querySelectorAll('a')) assert.equal(computeAccessibleName(link), 'Contact us');
  });
  test(`${branch} preserves informative image alternatives`, () => {
    const link = documentFor(h(SmartLink, { href }, h('img', { src: 'fixture.png', alt: 'View our roofing certification' }))).querySelector('a');
    assert.equal(computeAccessibleName(link), 'View our roofing certification');
  });
  test(`${branch} deliberately unnamed icons fail the naming check`, () => {
    const link = documentFor(h(SmartLink, { href }, icon())).querySelector('a');
    assert.equal(computeAccessibleName(link), '');
    assert.throws(() => assertNameIncludes(link, 'Contact us'), /meaningful accessible name/);
  });
}

test('external announcements follow the actual target without replacing the label', () => {
  for (const [props, suffix] of [
    [{}, ' (opens in a new tab)'],
    [{ openInNewTab: false }, ''],
    [{ target: '_self' }, ''],
    [{ target: '_blank', openInNewTab: false }, ' (opens in a new tab)'],
  ]) {
    const link = documentFor(h(SmartLink, { href: 'https://example.test', showExternalIcon: true, ...props }, h('span', null, 'Read reviews'))).querySelector('a');
    assert.equal(computeAccessibleName(link), `Read reviews${suffix}`);
    assert.ok(link.rel.includes('noopener') && link.rel.includes('noreferrer'));
  }
});

test('special schemes and downloads keep names, attributes and routing behavior', () => {
  for (const [href, props] of [['tel:+15550101234', {}], ['mailto:office@example.test', {}], ['/guide.pdf', { download: true }], [new URL('https://example.test/guide'), {}], [{ pathname: '/contact-us' }, {}]]) {
    const link = documentFor(h(SmartLink, { href, ...props, nofollow: true, 'data-tracking': 'fixture', unstyled: true, proseGuard: true }, h('span', null, 'Contact us'))).querySelector('a');
    assert.equal(computeAccessibleName(link), 'Contact us');
    assert.ok(link.rel.includes('nofollow'));
    assert.equal(link.dataset.tracking, 'fixture');
    assert.ok(link.hasAttribute('data-ui-link') && link.hasAttribute('data-unstyled'));
    if (props.download) assert.ok(link.hasAttribute('download'));
  }
});

test('both branches forward refs and click handlers', async () => {
  const dom = new JSDOM('<div id="root"></div>');
  const previous = { window: globalThis.window, document: globalThis.document, act: globalThis.IS_REACT_ACT_ENVIRONMENT };
  globalThis.window = dom.window; globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const mounted = createRoot(document.getElementById('root'));
  try {
    for (const href of ['/contact-us', 'https://example.test/contact']) {
      const ref = React.createRef(); let clicked = false;
      await act(async () => mounted.render(h(SmartLink, { href, ref, onClick: event => { event.preventDefault(); clicked = true; } }, 'Contact us')));
      assert.equal(ref.current, document.querySelector('a'));
      await act(async () => ref.current.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true })));
      assert.ok(clicked);
    }
  } finally {
    await act(async () => mounted.unmount());
    globalThis.window = previous.window; globalThis.document = previous.document;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.act;
    dom.window.close();
  }
});

test('hero CTAs use their visible labels', () => {
  const Hero = load('components/marketing/landing-page/LandingHero.tsx');
  const doc = documentFor(h(Hero, { scriptFontClassName: '' }));
  for (const link of doc.querySelectorAll('a')) assertNameIncludes(link, link.textContent);
});

test('trust badges retain all their displayed text', async () => {
  const TrustBar = load('components/marketing/landing-page/HeroTrustBar.tsx');
  const doc = documentFor(await TrustBar());
  assert.equal(doc.querySelectorAll('a').length, 4);
  for (const link of doc.querySelectorAll('a')) {
    for (const label of link.querySelectorAll('h3, p')) assertNameIncludes(link, label.textContent);
  }
});

test('footer image-only badges use their functional alternative', () => {
  const Badges = load('components/global-nav/footer/FooterBadges.tsx');
  const doc = documentFor(h(Badges, { badges: [{ id: 'fixture', href: 'https://example.test/certification', image: { url: 'https://images.test/badge.png', description: 'View our roofing certification', width: 100, height: 100 } }] }));
  assert.equal(computeAccessibleName(doc.querySelector('a')), 'View our roofing certification');
});

test('phone CTA includes the displayed number', async () => {
  const Sidebar = load('components/cta/SidebarCta.tsx');
  const doc = documentFor(await Sidebar());
  assertNameIncludes(doc.querySelector('a[href^="tel:"]'), settings.phone);
});

test('quick links include both their heading and displayed description', () => {
  const QuickLinks = load('components/global-nav/static-pages/QuickLinksPanel.tsx');
  const doc = documentFor(h(QuickLinks, { title: 'Resources', palette: {}, links: [{ href: '/project', label: 'Project Gallery', description: 'Explore our recent roofing projects', Icon: () => null }] }));
  assertNameIncludes(doc.querySelector('a'), 'Project Gallery');
  assertNameIncludes(doc.querySelector('a'), 'Explore our recent roofing projects');
});

const project = { slug: 'fixture-roof', title: 'Fixture roof', materialTypes: [{ name: 'Metal' }], roofColors: [], serviceAreas: [{ name: 'Fixture City' }], projectDescription: 'A durable roof for a synthetic home.', reviewSnippet: 'The synthetic project was completed carefully.', heroImage: { url: 'https://images.test/roof.jpg', altText: 'Blue metal roof' } };
for (const variant of ['standard', 'archive', 'related', 'compact']) {
  test(`project ${variant} names include the title, CTA and displayed facts`, () => {
    const Card = load('components/dynamic-content/project/ProjectArchiveCard.tsx');
    const doc = documentFor(h(Card, { project, variant }));
    const link = doc.querySelector('a');
    assertNameIncludes(link, project.title);
    assertNameIncludes(link, variant === 'compact' ? 'View project' : 'View project details');
    for (const label of link.querySelectorAll('dt, dd, p')) assertNameIncludes(link, label.textContent);
    assert.equal(documentFor(h(Card, { project, variant, linked: false })).querySelector('a'), null);
  });
}
for (const variant of ['standard', 'archive', 'compact']) {
  test(`blog ${variant} names include the title, CTA and displayed facts`, () => {
    const Card = load('components/dynamic-content/blog/BlogArchiveCard.tsx');
    const doc = documentFor(h(Card, { variant, post: { slug: 'fixture-post', title: 'Roof care guide', date: '2026-01-01', categories: ['Maintenance'], contentPlain: 'A synthetic roof care summary.' } }));
    const link = doc.querySelector('a');
    assertNameIncludes(link, 'Roof care guide'); assertNameIncludes(link, 'Read article');
    for (const label of link.querySelectorAll('dt, dd, p')) assertNameIncludes(link, label.textContent);
  });
}

test('project video link keeps its complete visible label before extra context', () => {
  const Video = load('components/dynamic-content/project/ProjectInlineVideo.tsx');
  const link = documentFor(h(Video, { title: 'Fixture roof', videoId: 'fixture-video' })).querySelector('a');
  assertNameIncludes(link, 'Watch on YouTube');
  assertNameIncludes(link, 'Fixture roof');
});

test('map trigger is named by its displayed action', () => {
  const Map = load('components/utils/LiteMap.tsx');
  const button = documentFor(h(Map, { addressQuery: 'Fixture City', brandName: 'Fixture Roofing' })).querySelector('button');
  assert.equal(computeAccessibleName(button), 'View interactive map');
});

test('footer and article/project controls offer one direct, accessible review link each', () => {
  for (const component of ['global-nav/footer/Footer', 'engagement/ShareWhatYouThink']) {
    const doc = documentFor(h(load('components/' + component + '.tsx')));
    const links = doc.querySelectorAll('a[href="/reviews"]');
    assert.equal(links.length, 1);
    assert.equal(computeAccessibleName(links[0]), 'Leave a Google review');
    assert.equal(links[0].closest('button, [data-ui-link]'), null);
    assert.equal(links[0].getAttribute('target'), component === 'global-nav/footer/Footer' ? '_blank' : null);
  }
});
