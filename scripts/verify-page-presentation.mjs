import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';
import { createReactFixture } from './lib/react-fixture.mjs';

const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server');
const mocks = {};
const { React, load, close } = createReactFixture(mocks);
const passthrough = (tag) => ({ children, ...props }) => {
  for (const key of ['proseGuard', 'prefetch', 'fill', 'priority', 'decorative', 'crop']) delete props[key];
  return React.createElement(tag, props, children);
};
const faqs = [
  { id: 'pace-credit', title: 'Does PACE financing affect my FICO score?', contentHtml: '<p>A synthetic answer.</p>' },
  { id: 'sonshine-help', title: 'How does SonShine Roofing help with roof financing?', contentHtml: '<p>Another synthetic answer.</p>' },
];
const originalFaqs = structuredClone(faqs);
const image = { url: 'https://images.test/roof.webp', description: 'Synthetic roof', type: 'image/webp', width: 1200, height: 800, focalPoint: null };
mocks['@/lib/content/static-media'] = { staticImage: () => image, staticImageUrl: () => image.url };
mocks['@/lib/content/directus-faqs'] = { listFaqs: async () => faqs };
mocks['@/lib/content/directus-site'] = { getSiteSettings: async () => ({ phone: '202-555-0100', phoneHref: 'tel:+12025550100' }) };
mocks['@/lib/content/blog'] = { listRelatedPosts: async () => [] };
mocks['@/components/utils/SmartLink'] = { __esModule: true, default: passthrough('a') };
mocks['@/components/media/StaticImage'] = { __esModule: true, default: passthrough('img') };
for (const path of [
  '@/components/lead-capture/financing/MonthlyEstimator',
  '@/components/lead-capture/lead-form/EvenSimplerLeadForm',
  '@/components/global-nav/static-pages/ServicesAside',
  '@/components/engagement/YouMayAlsoLike',
]) mocks[path] = { __esModule: true, default: () => null };

// Resolve only async server components; React still renders the real Hero,
// Accordion, program cards, FAQ client and JSON-LD components normally.
async function resolveServerComponents(node) {
  if (Array.isArray(node)) return Promise.all(node.map(resolveServerComponents));
  if (!React.isValidElement(node)) return node;
  if (typeof node.type === 'function' && node.type.constructor.name === 'AsyncFunction') {
    return resolveServerComponents(await node.type(node.props));
  }
  if (!Object.hasOwn(node.props, 'children')) return node;
  const children = await resolveServerComponents(node.props.children);
  return Array.isArray(children)
    ? React.cloneElement(node, {}, ...children)
    : React.cloneElement(node, {}, children);
}
async function render(component, props = {}) {
  return new JSDOM(renderToStaticMarkup(await resolveServerComponents(React.createElement(component, props)))).window.document;
}
let checks = 0;
async function check(name, callback) {
  try { await callback(); checks++; } catch (error) { error.message = `${name}: ${error.message}`; throw error; }
}

try {
  const { toTitleCase } = load('lib/ui/title-case.ts');
  await check('title case preserves acronyms, proper names, contractions and punctuation', () => {
    assert.equal(toTitleCase('Does PACE financing affect my FICO score?'), 'Does PACE Financing Affect My FICO Score?');
    assert.equal(toTitleCase('How does SonShine Roofing work with YGrene?'), 'How Does SonShine Roofing Work with YGrene?');
    assert.equal(toTitleCase('What’s next: a credit-based option?'), 'What’s Next: A Credit-Based Option?');
    assert.equal(toTitleCase('A guide to iPhone photos and roof financing'), 'A Guide to iPhone Photos and Roof Financing');
  });

  const Hero = load('components/ui/Hero.tsx').default;
  await check('regular hero presents semantic subtitle without upper or lower eyebrow slots', async () => {
    const subtitle = 'Residential roof repair in Sarasota, Florida, and surrounding areas.';
    const doc = await render(Hero, {
      title: 'Roof Repair', subtitle, showReviewSummary: false,
      eyebrow: 'Legacy upper label', eyelash: 'Legacy lower label',
    });
    const heading = doc.querySelector('h1');
    assert.equal(heading.previousElementSibling, null);
    assert.equal(heading.nextElementSibling.textContent, subtitle);
    assert.doesNotMatch(doc.body.textContent, /Legacy (?:upper|lower) label/);
  });

  const Financing = load('app/(site)/financing/page.tsx').default;
  await check('financing headings and FAQ structured data share title case without mutating CMS records', async () => {
    const doc = await render(Financing);
    const headings = [...doc.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((node) => node.textContent.trim());
    for (const expected of ['Choose a Roof Financing Plan', 'Which Option Fits Me?', 'What’s Next?', 'Does PACE Financing Affect My FICO Score?']) {
      assert.ok(headings.includes(expected), `Expected heading: ${expected}`);
    }
    for (const heading of headings) assert.equal(heading, toTitleCase(heading));
    const schema = [...doc.querySelectorAll('script[type="application/ld+json"]')]
      .map((node) => JSON.parse(node.textContent)).find((entry) => entry['@type'] === 'FAQPage');
    const questions = [...doc.querySelectorAll('.faq-answer')].map((node) => node.closest('details').querySelector('h3').textContent);
    assert.deepEqual(schema.mainEntity.map((entry) => entry.name), questions);
    assert.deepEqual(faqs, originalFaqs, 'The canonical CMS question data is unchanged');
    const FaqList = load('components/dynamic-content/faq/FaqInlineList.tsx').default;
    const ordinaryPage = await render(FaqList, { initialItems: faqs });
    assert.deepEqual([...ordinaryPage.querySelectorAll('details h3')].map((node) => node.textContent), faqs.map((faq) => faq.title));
  });

  const Repair = load('app/(site)/roof-repair/page.tsx').default;
  await check('roof repair opens only Curling Shingles and keeps native disclosure toggles', async () => {
    const doc = await render(Repair);
    const details = [...doc.querySelectorAll('details')];
    assert.equal(details.length, 17, 'Five repair topics, ten repair/replace conditions and two fixture FAQs render');
    assert.deepEqual(details.filter((node) => node.open).map((node) => node.querySelector('summary').textContent), ['Curling Shingles']);
    details[0].querySelector('summary').click();
    assert.equal(details[0].open, false);
    details[1].querySelector('summary').click();
    assert.equal(details[1].open, true);
    assert.ok(details.slice(2).every((node) => !node.open));
    assert.match(doc.querySelector('h1').nextElementSibling.textContent, /residential roof repair in Sarasota, Florida, and surrounding areas/i);
  });
  console.log(`Page presentation checks passed (${checks} scenarios).`);
} finally {
  await close();
}
