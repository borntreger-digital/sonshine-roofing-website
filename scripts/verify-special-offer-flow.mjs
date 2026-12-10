import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { JSDOM } from 'jsdom';
import { mapSpecialOffer, SPECIAL_OFFER_FIELDS } from '../lib/content/build/offers.ts';
import { SNAPSHOT_FILES, snapshotHash, verifyDeploymentSnapshot } from '../lib/content/deployment-snapshot.mjs';

const require = createRequire(import.meta.url);
const root = resolve(new URL('../', import.meta.url).pathname);
const dom = new JSDOM('<div id="root"></div>', {
  url: 'https://example.test/special-offers/fixture?utm_source=fixture',
});
for (const key of [
  'window',
  'document',
  'HTMLElement',
  'HTMLInputElement',
  'Event',
  'MouseEvent',
  'FormData',
])
  globalThis[key] = dom.window[key];
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
HTMLElement.prototype.scrollIntoView = function () {};
// Layout is verified in the browser; JSDOM has no ResizeObserver implementation.
globalThis.ResizeObserver = class {
  observe() {}
  disconnect() {}
};
const intersections = [];
globalThis.IntersectionObserver = class {
  constructor(callback) {
    intersections.push(callback);
  }
  observe() {}
  disconnect() {}
};
const React = require('react');
const { act } = React;
const { createRoot } = require('react-dom/client');
const { renderToStaticMarkup } = require('react-dom/server');
const link = ({ children, ...props }) => {
  delete props.proseGuard;
  return React.createElement('a', props, children);
};
function loader(overrides = {}) {
  const cache = new Map();
  function load(filename) {
    filename = resolve(root, filename);
    if (cache.has(filename)) return cache.get(filename).exports;
    const loadedModule = { exports: {} };
    cache.set(filename, loadedModule);
    if (filename.endsWith('.module.css')) {
      // Keep route/form behavior real while leaving layout to compiled CSS/browser checks.
      assert.ok(existsSync(filename), `Missing fixture stylesheet ${filename}`);
      loadedModule.exports = {
        __esModule: true,
        default: new Proxy({}, { get: (_target, key) => typeof key === 'string' ? key : undefined }),
      };
      return loadedModule.exports;
    }
    const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
      fileName: filename,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;
    function localRequire(id) {
      if (Object.hasOwn(overrides, id)) return overrides[id];
      if (id === 'server-only') return {};
      if (id === '@/components/utils/SmartLink') return { default: link, __esModule: true };
      if (id.startsWith('@/') || id.startsWith('.')) {
        const base = id.startsWith('@/')
          ? resolve(root, id.slice(2))
          : resolve(dirname(filename), id);
        const path = [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`].find(existsSync);
        assert.ok(path, `Missing module ${id}`);
        return load(path);
      }
      return require(id);
    }
    new Function('require', 'module', 'exports', code)(
      localRequire,
      loadedModule,
      loadedModule.exports,
    );
    return loadedModule.exports;
  }
  return load;
}

const config = {
  url: 'https://cms.example.test',
  clientSlug: 'sonshine-roofing',
  token: 'synthetic',
};
const introduction = 'A complete introduction without truncation. '.repeat(10);
const raw = {
  slug: 'fixture',
  title: 'Fixture offer',
  eyebrow: 'Fixture savings',
  introduction,
  description:
    '<p>Roof <b>savings</b> &amp; details.</p><ul><li>Residential only</li></ul><a href="https://example.test" target="_blank">Terms</a><img src=x onerror=alert(1)><script>unsafe()</script><a href="javascript:alert(1)">bad</a>',
  noindex: true,
  offer_code: 'SYNTHETIC',
  expiration_date: '2099-01-01',
  discount: '$10 off',
  conversion_value: 123,
  featured_image: { id: 'fixture-image' },
};
const normalized = mapSpecialOffer(raw, config);
assert.ok(SPECIAL_OFFER_FIELDS.includes('conversion_value'));
assert.equal(normalized.conversionValue, raw.conversion_value);
assert.equal(mapSpecialOffer({ ...raw, conversion_value: 0 }, config).conversionValue, 0);
for (const value of [undefined, null, '', '123', -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
  assert.throws(() => mapSpecialOffer({ ...raw, conversion_value: value }, config), /conversion_value.*fixture/);
}

// Re-sealing an old/invalid snapshot must not bypass the required CMS value.
const snapshotRoot = mkdtempSync(join(tmpdir(), 'sonshine-offer-value-'));
try {
  const clientSlug = 'sonshine-roofing';
  const projects = { version: 3, clientSlug };
  const snapshots = {
    'projects.json': projects,
    'locations.json': { version: 1, clientSlug, projectSnapshotHash: snapshotHash(JSON.stringify(projects)) },
    'static-media.json': { version: 1, clientSlug },
    'editorial.json': {
      version: 1, clientSlug, assetOrigin: 'https://cms.example.test',
      posts: [], topics: [], persons: [], glossary: [], websitePages: [], sponsors: [], reviews: [],
      redirects: [], legacyMediaRedirects: [], routeOwners: [], offers: [],
      legalCopy: { privacyPolicyHtml: 'Synthetic', termsOfUseHtml: 'Synthetic' },
      reviewsCarousel: {}, buildSettings: { contentSecurityPolicy: "default-src 'self'" },
    },
  };
  mkdirSync(join(snapshotRoot, '.generated'), { recursive: true });
  mkdirSync(join(snapshotRoot, 'public/__sitemaps'), { recursive: true });
  writeFileSync(join(snapshotRoot, 'public/__sitemaps/static-routes.json'), '{}');
  const seal = (value) => {
    snapshots['editorial.json'].offers = [{ slug: 'fixture', conversionValue: value }];
    const files = {};
    for (const name of SNAPSHOT_FILES) {
      const bytes = JSON.stringify(snapshots[name]);
      writeFileSync(join(snapshotRoot, '.generated', name), bytes);
      files[`.generated/${name}`] = snapshotHash(bytes);
    }
    files['public/__sitemaps/static-routes.json'] = snapshotHash('{}');
    files['public/llms.txt'] = null;
    writeFileSync(join(snapshotRoot, '.generated/content-manifest.json'), JSON.stringify({
      version: 1, clientSlug, files, digest: snapshotHash(JSON.stringify(files)),
    }));
  };
  for (const value of [0, 123]) {
    seal(value);
    assert.equal(verifyDeploymentSnapshot(snapshotRoot).snapshots['editorial.json'].offers[0].conversionValue, value);
  }
  for (const value of [undefined, null, '', '123', -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    seal(value);
    assert.throws(() => verifyDeploymentSnapshot(snapshotRoot), /conversion_value.*fixture/);
  }
} finally {
  rmSync(snapshotRoot, { recursive: true, force: true });
}
assert.equal(normalized.introduction, introduction.trim());
assert.match(normalized.descriptionHtml, /<strong>savings<\/strong>/);
assert.match(normalized.descriptionHtml, /<ul><li>Residential only<\/li><\/ul>/);
assert.match(normalized.descriptionHtml, /rel="noopener noreferrer"/);
assert.doesNotMatch(normalized.descriptionHtml, /script|unsafe\(|onerror|javascript:|<img/);
assert.doesNotMatch(normalized.description, /<\/?(?:p|strong|ul|li|a)\b|&amp;/);
for (const field of ['eyebrow', 'introduction']) {
  assert.ok(SPECIAL_OFFER_FIELDS.includes(field));
  for (const blank of [undefined, null, '', '  '])
    assert.throws(
      () => mapSpecialOffer({ ...raw, [field]: blank }, config),
      /hero copy is incomplete/,
    );
}

let currentOffer = normalized;
let renderedOfferProps = null;
const settings = { phone: '555-0100', phoneHref: 'tel:+15550100' };
const routeLoad = loader({
  'next/navigation': {
    notFound: () => {
      throw new Error('NOT_FOUND');
    },
  },
  '@/lib/content/directus-special-offers': {
    getSpecialOfferBySlug: async () => currentOffer,
    listSpecialOfferSlugs: async () => ['fixture'],
  },
  '@/lib/content/directus-site': { getSiteSettings: async () => settings },
  '@/lib/seo/site': { SITE_ORIGIN: 'https://example.test' },
  '@/lib/seo/meta': { buildBasicMetadata: (value) => value },
  '@/lib/content/static-media': {},
  '@/components/lead-capture/special-offer/SpecialOfferTrust': {
    __esModule: true,
    default: () => React.createElement('aside', null, 'Trust fixture'),
  },
  '@/components/lead-capture/special-offer/SpecialOfferForm': {
    __esModule: true,
    default: (props) => {
      renderedOfferProps = props;
      return React.createElement('form', null, 'Coupon form fixture');
    },
  },
});
const route = routeLoad('app/(site)/special-offers/[slug]/page.tsx');
const pageInput = { params: Promise.resolve({ slug: 'fixture' }) };
const pageHtml = renderToStaticMarkup(await route.default(pageInput));
const page = new JSDOM(pageHtml).window.document;
assert.equal(renderedOfferProps.offerConversionValue, normalized.conversionValue);
assert.ok(pageHtml.indexOf('Fixture savings') < pageHtml.indexOf('<h1'));
assert.ok(
  page.body.textContent.includes(introduction.trim()),
  'Hero must preserve more than 180 characters',
);
assert.ok(pageHtml.indexOf('Offer Details') < pageHtml.indexOf('id="claim-offer"'));
assert.ok(page.querySelector('article ul li'));
assert.ok(page.querySelector('a[href="#claim-offer"]')?.textContent.includes('Redeem Offer'));
assert.doesNotMatch(pageHtml, /ROOFING SERVICES|Limited-Time Offer/);
assert.doesNotMatch((await route.generateMetadata(pageInput)).description, /<p>|<strong>/);
for (const [change, label] of [
  [{ expirationDate: '2000-01-01' }, 'This offer has expired'],
  [{ offerCode: null }, 'This offer is unavailable'],
]) {
  currentOffer = { ...normalized, ...change };
  const html = renderToStaticMarkup(await route.default(pageInput));
  assert.ok(html.includes(label));
  assert.doesNotMatch(html, /Coupon form fixture|Redeem Offer/);
}

// Offer dates remain visible as plain hero text, including expired offers.
for (const [expirationDate, expectedPrefix] of [
  ['2099-01-01', 'Valid through'],
  ['2000-01-01', 'Expired on'],
  [null, null],
]) {
  currentOffer = { ...normalized, expirationDate };
  const doc = new JSDOM(renderToStaticMarkup(await route.default(pageInput))).window.document;
  const hero = doc.querySelector('section');
  const expiration = [...hero.querySelectorAll('p')].filter((p) =>
    /^(Valid through|Expired on) /.test(p.textContent),
  );
  assert.equal(expiration.length, expectedPrefix ? 1 : 0);
  if (expectedPrefix) {
    assert.ok(expiration[0].textContent.startsWith(`${expectedPrefix} `));
    assert.doesNotMatch(expiration[0].className, /rounded|border|bg-/);
  }
}

// The actual form/payload/validation/analytics run with a synthetic transport only.
const events = [];
const requests = [];
let response = { ok: false, status: 503, body: { ok: false, error: 'Synthetic failure' } };
let redirected = null;
let redirectedValue;
let token = 'synthetic-token';
const query = new URLSearchParams('utm_source=fixture');
const overrides = {
  'next/navigation': { useSearchParams: () => query },
  '@/lib/telemetry/gtm': { pushToDataLayer: (value) => events.push(value) },
  '@/lib/telemetry/meta': { trackMetaPixel: () => {} },
  '@/components/lead-capture/Turnstile': {
    __esModule: true,
    default: () =>
      React.createElement('input', {
        type: 'hidden',
        name: 'cfToken',
        value: token,
        readOnly: true,
      }),
  },
};
const load = loader(overrides);
const thankYou = load('lib/lead-capture/thank-you.ts');
overrides['@/lib/lead-capture/thank-you'] = {
  ...thankYou,
  redirectToThankYou: (payload, value) => {
    redirected = payload;
    redirectedValue = value;
  },
};
const Form = load('components/lead-capture/special-offer/SpecialOfferForm.tsx').default;
globalThis.fetch = async (url, options) => {
  assert.equal(url, '/api/lead', 'All network must stay inside the synthetic lead transport');
  requests.push(JSON.parse(options.body));
  return { ok: response.ok, status: response.status, json: async () => response.body };
};
let mounted;
const props = {
  offerCode: 'SYNTHETIC',
  offerSlug: 'fixture',
  offerConversionValue: normalized.conversionValue,
  offerTitle: 'Fixture offer',
  offerDiscount: '$10 off',
  offerExpiration: '2099-01-01',
};
async function mount(extra = {}) {
  await act(async () => {
    mounted?.unmount();
    mounted = createRoot(document.getElementById('root'));
    mounted.render(React.createElement(Form, { ...props, ...extra }));
  });
}
async function input(id, value) {
  const element = document.getElementById(id);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function submit() {
  await act(async () =>
    document
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
  );
}
await mount();
assert.equal(document.querySelectorAll('input[type=radio]:checked').length, 0);
const disclosures = document.querySelector('[data-form-disclosures]');
assert.ok(disclosures, 'Shared offer disclosure is present');
assert.equal(document.querySelectorAll('[data-form-disclosures]').length, 1);
assert.equal(disclosures.querySelectorAll('p').length, 1);
assert.equal(document.body.textContent.match(/Message frequency varies/g)?.length, 1);
assert.equal(disclosures.closest('[data-form-card]'), null, 'Disclosure remains outside the offer card');
assert.equal(document.querySelectorAll('[data-form-card] input[type=radio]').length, 4, 'Separate consent controls remain inside the card');
await act(async () => {
  intersections.at(-1)([{ isIntersecting: true, intersectionRatio: 0.2 }]);
  intersections.at(-1)([{ isIntersecting: true, intersectionRatio: 0.2 }]);
});
assert.equal(events.filter((event) => event.event === 'special_offer_form_view').length, 1);
await submit();
assert.equal(document.activeElement.id, 'firstName');
assert.equal(requests.length, 0);
for (const [id, value] of [
  ['firstName', 'Synthetic'],
  ['lastName', 'Tester'],
  ['email', 'coupon@example.test'],
  ['phone', '9415550100'],
])
  await input(id, value);
await submit();
assert.equal(document.activeElement.name, 'smsProjectConsent');
assert.equal(requests.length, 0);
for (const name of ['smsProjectConsent', 'smsMarketingConsent'])
  await act(async () => document.querySelector(`input[name="${name}"][value="no"]`).click());
const verification = document.querySelector('input[name="cfToken"]');
verification.value = '';
await submit();
assert.equal(requests.length, 0);
assert.equal(document.activeElement.getAttribute('role'), 'alert');
assert.ok(events.some((event) => event.error_type === 'verification'));
verification.value = token;
await submit();
assert.equal(requests.length, 1);
assert.equal(document.activeElement.getAttribute('role'), 'alert');
assert.equal(document.getElementById('email').value, 'coupon@example.test');
assert.equal(requests[0].smsConsent.projectSms, 'no');
assert.equal(requests[0].smsConsent.marketingSms, 'no');
assert.equal(requests[0].details.offerCode, 'SYNTHETIC');
assert.equal(requests[0].source.utm_source, 'fixture');
assert.equal(redirected, null);
assert.equal(events.filter((event) => event.event === 'special_offer_claimed').length, 0);
response = { ok: true, status: 200, body: { ok: true } };
await submit();
assert.equal(redirected.formType, 'special-offer');
assert.equal(redirectedValue, normalized.conversionValue);
assert.deepEqual(Object.keys(redirected.details).sort(), ['discount', 'offerCode', 'offerSlug', 'offerTitle']);
assert.equal(events.filter((event) => event.event === 'special_offer_form_start').length, 1);
assert.equal(events.filter((event) => event.event === 'special_offer_claimed').length, 1);
thankYou.persistThankYouContext(redirected, redirectedValue);
const context = thankYou.readThankYouContext(redirected.sri_lead_id);
const conversion = thankYou.fireAdsLeadSubmitOnce(context);
assert.equal(conversion.conversion_value, normalized.conversionValue);
assert.equal(conversion.lead_type, 'special_offer');
assert.equal(conversion.projectType, null);
assert.equal(conversion.offer_slug, 'fixture');
assert.equal(conversion.offer_code, 'SYNTHETIC');
assert.equal(conversion.currency, 'USD');
assert.equal(conversion.lead_id, redirected.sri_lead_id);
assert.equal(context.source.gclid, undefined, 'No click ID is needed for offer conversions');
assert.equal(thankYou.fireAdsLeadSubmitOnce(context), null, 'Refresh must not duplicate an offer conversion');
assert.equal(thankYou.fireAdsLeadSubmitOnce({ ...context, offer: { ...context.offer, conversionValue: 456 } }), null, 'Changed values must not replay converted IDs');
const gtmModel = { projectType: 'retail', lead_type: 'roof_replacement', ...conversion };
assert.equal(gtmModel.projectType, null, 'The offer event must clear earlier canonical project classification');
assert.ok(!['roof_repair', 'roof_replacement'].includes(gtmModel.lead_type), 'Existing Ads tags must not match the special-offer event');
for (const source of [{ page: '/special-offers/fixture' }, { page: '/special-offers/fixture', gclid: 'synthetic-click' }]) {
  const zero = thankYou.buildAdsLeadDataLayerEvent(thankYou.buildThankYouContext({ ...redirected, source }, 0));
  assert.equal(zero.conversion_value, 0);
}
for (const value of [undefined, null, '', '123', -1, 1.5, NaN, Infinity]) {
  assert.equal(thankYou.buildAdsLeadDataLayerEvent(thankYou.buildThankYouContext(redirected, value)), null, 'Malformed browser context must not invent a value');
}
assert.equal(thankYou.buildAdsLeadDataLayerEvent({ ...context, offer: undefined }), null);
assert.doesNotMatch(
  JSON.stringify(events),
  /coupon@example|Synthetic failure|9415550100|"firstName":"Synthetic"/,
);
assert.ok(events.some((event) => event.error_type === 'submission'));
await mount({ offerExpiration: '2000-01-01' });
const before = requests.length;
await submit();
assert.equal(requests.length, before);
assert.match(document.body.textContent, /This offer has expired/);
await act(async () => mounted.unmount());

// Render the actual coupon-specific thank-you view and automatic review choice.
const viewLoad = loader({
  ...overrides,
  '@/lib/lead-capture/thank-you': {
    readThankYouContext: () => context,
    fireAdsLeadSubmitOnce: () => null,
    buildAdsLeadDataLayerEvent: () => null,
  },
  '@/lib/content/directus-reviews': {
    getGoogleReviews: async () => [
      { author_name: 'Older fixture', text: 'Older review', rating: 5, time: 100 },
      {
        author_name: 'Latest fixture',
        text: 'Newest review',
        rating: 5,
        time: 200,
        author_url: 'https://example.test/review',
      },
      { author_name: 'Ineligible fixture', text: 'Do not show', rating: 4, time: 300 },
    ],
    getReviewsCarouselSettings: async () => ({ gbpProfileLink: 'https://example.test/reviews' }),
  },
});
const Confirmation = viewLoad('components/lead-capture/thank-you/ThankYouClient.tsx').default;
const serverConfirmation = renderToStaticMarkup(React.createElement(Confirmation));
assert.match(serverConfirmation, />Thank you<\/h1>/, 'Server output cannot read browser-only lead state');
const confirmationRoot = createRoot(document.getElementById('root'));
await act(async () => confirmationRoot.render(React.createElement(Confirmation)));
const confirmation = document.getElementById('root').innerHTML;
assert.match(confirmation, /Your coupon is on the way/);
assert.match(confirmation, /check your spam or promotions folder/);
assert.doesNotMatch(confirmation, /SYNTHETIC|9415550100|coupon@example/);
await act(async () => confirmationRoot.unmount());
const trust = renderToStaticMarkup(
  await viewLoad('components/lead-capture/special-offer/SpecialOfferTrust.tsx').default({
    settings: null,
  }),
);
assert.match(trust, /Newest review/);
assert.doesNotMatch(trust, /Older review|Do not show/);
console.log(
  'Verified offer content, mandatory hero fields, HTML safety, layout, unavailable states, review selection, synthetic form errors/success, consent, attribution, analytics privacy, and confirmation.',
);
