import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';
import { createReactFixture } from './lib/react-fixture.mjs';

const require = createRequire(import.meta.url);
const { renderToStaticMarkup } = require('react-dom/server');
const mocks = {};
const { React, act, load, mount, click, close } = createReactFixture(mocks);
const passthrough = (tag) => ({ children, ...props }) => {
  for (const key of ['proseGuard', 'prefetch', 'fill', 'priority', 'decorative', 'crop', 'activePath', 'introduction']) delete props[key];
  return React.createElement(tag, props, children);
};
const faqs = [
  { id: 'pace-credit', title: 'Does PACE financing affect my FICO score?', contentHtml: '<p>A synthetic <a href="/faq">answer</a>.</p><ul><li>A useful detail.</li></ul>' },
  { id: 'sonshine-help', title: 'How does SonShine Roofing help with roof financing?', contentHtml: '<p>Another synthetic answer.</p>' },
];
const originalFaqs = structuredClone(faqs);
const image = { url: 'https://images.test/roof.webp', description: 'Synthetic roof', type: 'image/webp', width: 1200, height: 800, focalPoint: null };
mocks['@/lib/content/static-media'] = { staticImage: () => image, staticImageUrl: () => image.url };
mocks['@/lib/content/directus-faqs'] = {
  listFaqs: async () => faqs,
  listAllFaqs: async () => faqs,
  groupFaqsForArchive: () => faqs.map((faq, index) => ({ key: `topic-${index}`, title: `Topic ${index}`, items: [faq] })),
};
mocks['@/components/resources/ResourcePage'] = { __esModule: true, default: passthrough('main') };
const settings = { phone: '202-555-0100', phoneHref: 'tel:+12025550100', languagesServed: ['English'] };
mocks['@/lib/content/directus-site'] = { getSiteSettings: async () => settings };
mocks['@/lib/content/locations'] = { listCoverageAreas: () => [] };
mocks['@/lib/content/site-settings-context'] = { useSiteSettings: () => settings };
mocks['@/lib/content/blog'] = { listRelatedPosts: async () => [] };
mocks['@/lib/content/persons'] = { getPersonProfileImage: async () => ({ url: image.url, altText: 'Synthetic person' }) };
mocks['next/link'] = { __esModule: true, default: passthrough('a') };
mocks['@/components/utils/SmartLink'] = { __esModule: true, default: passthrough('a') };
mocks['@/components/media/StaticImage'] = { __esModule: true, default: passthrough('img') };
for (const path of [
  '@/components/lead-capture/financing/MonthlyEstimator',
  '@/components/lead-capture/lead-form/ContactLeadForm',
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
  await check('financing FAQ headings and structured data preserve sentence-case CMS questions', async () => {
    const doc = await render(Financing);
    const headings = [...doc.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((node) => node.textContent.trim());
    for (const expected of ['Choose a Roof Financing Plan', 'Which Option Fits Me?', 'Documents You’ll Need', 'Financing FAQs']) {
      assert.ok(headings.includes(expected), `Expected heading: ${expected}`);
    }
    const schema = [...doc.querySelectorAll('script[type="application/ld+json"]')]
      .map((node) => JSON.parse(node.textContent)).find((entry) => entry['@type'] === 'FAQPage');
    const questions = [...doc.querySelectorAll('.faq-answer')].map((node) => node.closest('details').querySelector('h3').textContent);
    assert.deepEqual(questions, originalFaqs.map((faq) => faq.title), 'Visible questions retain the exact CMS casing');
    assert.deepEqual(schema.mainEntity.map((entry) => entry.name), questions);
    assert.deepEqual(faqs, originalFaqs, 'The canonical CMS question data is unchanged');
    const FaqList = load('components/dynamic-content/faq/FaqInlineList.tsx').default;
    const ordinaryPage = await render(FaqList, { initialItems: faqs });
    assert.deepEqual([...ordinaryPage.querySelectorAll('details h3')].map((node) => node.textContent), faqs.map((faq) => faq.title));
  });

  const Repair = load('app/(site)/roof-repair/page.tsx').default;
  const checkGroups = (doc, counts) => {
    const groups = [...doc.querySelectorAll('[data-accordion-group]')];
    assert.deepEqual(groups.map(group => group.querySelectorAll('details').length), counts);
    for (const group of groups) {
      const items = [...group.querySelectorAll('details')];
      assert.deepEqual(items.map(item => item.open), items.map((_, index) => index === 0));
      assert.ok(items.every(item => !item.hasAttribute('name')), 'Groups remain non-exclusive');
      assert.ok(items.every(item => item.querySelectorAll('summary svg').length === 1), 'Only disclosure chevrons remain');
    }
    for (const answer of doc.querySelectorAll('.faq-answer')) {
      assert.equal(answer.closest('.not-prose'), null, 'FAQ rich text stays inside active prose typography');
    }
    return groups;
  };

  await check('FAQ archive opens the first answer in every topic and preserves answer IDs and JSON-LD', async () => {
    const FaqArchive = load('app/(site)/faq/page.tsx').default;
    const doc = await render(FaqArchive);
    checkGroups(doc, [1, 1]);
    assert.deepEqual([...doc.querySelectorAll('.faq-item')].map(item => item.id), faqs.map(faq => `faq-${faq.id}`));
    assert.ok(doc.querySelectorAll('.faq-topic .faq-count').length === 2);
    const schema = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(node => JSON.parse(node.textContent)).find(entry => entry['@type'] === 'FAQPage');
    assert.deepEqual(schema.mainEntity.map(item => item.name), faqs.map(faq => faq.title));
  });

  await check('roof repair opens the first item per group and keeps native disclosure toggles', async () => {
    const doc = await render(Repair);
    const groups = checkGroups(doc, [5, 5, 5, 2]);
    const details = [...groups[0].querySelectorAll('details')];
    details[1].querySelector('summary').click();
    assert.equal(details[0].open, true);
    assert.equal(details[1].open, true);
    details[0].querySelector('summary').click();
    assert.equal(details[0].open, false);
    assert.equal(details[1].open, true);
    assert.match(doc.querySelector('h1').nextElementSibling.textContent, /residential roof repair in Sarasota, Florida, and surrounding areas/i);
  });

  await check('replacement and hours groups share the first-open pattern', async () => {
    const Replacement = load('app/(site)/roof-replacement-sarasota-fl/page.tsx').default;
    checkGroups(await render(Replacement), [5, 5, 5, 2]);
    const Hours = load('components/marketing/about-page/HoursAndInformation.tsx').HoursAndInformation;
    const doc = await render(Hours);
    checkGroups(doc, [8]);
    assert.equal(doc.getElementById('hours-and-information').textContent, 'Hours and Information');
  });

  await check('TipTop preserves all 18 checkpoint labels and explanations in four groups', async () => {
    const { default: TipTop, ROOF_CHECKUP_SECTIONS: sections } = load('components/marketing/service-pages/TipTopRoofCheckup.tsx');
    const doc = await render(TipTop);
    const groups = checkGroups(doc, [11, 3, 2, 2]);
    groups.forEach((group, index) => {
      const source = sections[index];
      assert.equal(group.id, `checklist-${source.key}`);
      assert.equal(group.querySelector('h3').textContent, source.title);
      assert.deepEqual([...group.querySelectorAll('summary h4')].map(node => node.textContent), source.items.map(item => item.label));
      assert.deepEqual([...group.querySelectorAll('details > div > p')].map(node => node.textContent), source.items.map(item => item.why));
      assert.equal(group.querySelectorAll('svg:not(.lucide-chevron-down)').length, 0);
    });
  });

  await check('landing FAQ uses the shared group without changing its question or answer content', async () => {
    const { LandingFaq } = load('components/landing/LandingSections.tsx');
    const doc = await render(LandingFaq, { items: faqs.map(faq => ({ question: faq.title, answer: faq.contentHtml })) });
    checkGroups(doc, [2]);
    assert.deepEqual([...doc.querySelectorAll('summary h3')].map(node => node.textContent), faqs.map(faq => faq.title));
  });

  await check('inline FAQ hydration and bulk controls preserve first-open defaults and independent user toggles', async () => {
    const InlineFaq = load('components/dynamic-content/faq/FaqInlineListClient.tsx').default;
    await mount(InlineFaq, { heading: 'Fixture FAQs', seeMoreHref: '/faq', items: faqs });
    checkGroups(document, [2]);
    const items = [...document.querySelectorAll('details')];
    const toggleAll = document.querySelector('button');
    await click(toggleAll);
    assert.ok(items.every(item => item.open));
    await click(toggleAll);
    assert.ok(items.every(item => !item.open));
    await click(items[1].querySelector('summary'));
    await act(async () => items[1].dispatchEvent(new Event('toggle')));
    assert.deepEqual(items.map(item => item.open), [false, true]);
    assert.match(toggleAll.textContent, /Expand all/);
  });

  await check('excluded components and standalone eligibility disclosures retain their defaults and icons', async () => {
    const RoofCareClub = load('components/marketing/service-pages/RoofCareClub.tsx').default;
    const club = await render(RoofCareClub);
    const benefits = [...club.querySelectorAll('details')];
    assert.equal(benefits.length, 5);
    assert.ok(benefits.every(item => !item.open));
    assert.ok(benefits.every(item => item.querySelector('summary .lucide-circle-check')));
    const Why = load('components/marketing/landing-page/WhyHomeownersChooseUs.tsx').default;
    const why = await render(Why);
    const pillars = [...why.querySelectorAll('details')];
    assert.deepEqual(pillars.map(item => item.open), [true, false, false, false]);
    assert.ok(pillars.every(item => item.querySelectorAll('summary svg').length === 2));
    const financingIcon = pillars[0].querySelector('summary svg').parentElement;
    assert.ok(financingIcon.classList.contains('text-(--brand-orange)'));
    assert.ok(!financingIcon.classList.contains('text-(--brand-blue)'), 'Excluded orange icon keeps its original merged theme');
    const finance = await render(Financing);
    for (const id of ['ygrene-program-card', 'service-finance-program-card']) {
      const eligibility = finance.getElementById(id).querySelector('details');
      assert.equal(eligibility.open, false);
      assert.equal(eligibility.querySelectorAll('summary svg').length, 1);
      assert.ok(eligibility.querySelector('details > div svg'), 'Answer content icons remain');
    }
  });
  console.log(`Page presentation checks passed (${checks} scenarios).`);
} finally {
  await close();
}
