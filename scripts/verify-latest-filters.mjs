import assert from 'node:assert/strict';
import { createReactFixture } from './lib/react-fixture.mjs';

const mocks = {};
const { React, load, mount, render, click, close } = createReactFixture(mocks);
mocks['@/components/utils/SmartLink'] = {
  __esModule: true,
  default: ({ children, ...props }) => {
    delete props.proseGuard;
    return React.createElement('a', props, children);
  },
};
const variants = [
  {
    name: 'Posts', keys: ['roof-repair', 'hurricane-preparation', 'energy-efficient-roofing'],
    labels: ['Roof Repair', 'Hurricane Prep', 'Energy-Efficiency'],
    heading: 'Latest Roofing Insights', highlight: 'Roofing Insights',
    aria: 'Latest blog filters', prompt: 'Filter by Category', margin: true,
  },
  {
    name: 'Projects', keys: ['tile', 'shingle', 'metal'], labels: ['Tile', 'Shingle', 'Metal'],
    heading: 'Shingle, Metal & Tile Roof Replacement', highlight: 'Shingle, Metal & Tile',
    aria: 'Latest project filters', prompt: 'Filter by Material', margin: false,
  },
];
let checks = 0;
try {
  for (const variant of variants) {
    const Client = load(`components/dynamic-content/latest-filters/Latest${variant.name}Filter.client.tsx`).default;
    const props = {
      showHeader: true, description: 'Synthetic description', ctaHref: '/fixture-archive', ctaLabel: 'Fixture archive',
      tabs: variant.keys.map((key, index) => ({ key, totalCount: index + 3, slugs: index === 0 ? ['b', 'missing', 'a'] : index === 1 ? ['c'] : [] })),
      initialKey: variant.keys[1],
      cardLookup: Object.fromEntries(['a', 'b', 'c'].map(slug => [slug, React.createElement('article', { 'data-card': slug }, slug)])),
      emptyState: React.createElement('p', { 'data-empty': '' }, 'No matches'),
    };
    const cards = () => [...document.querySelectorAll('[data-card]')].map(node => node.dataset.card);
    const tab = index => document.querySelector(`[data-tab="${variant.keys[index]}"]`);
    await mount(Client, props);
    assert.equal(document.querySelector('h2').textContent, variant.heading);
    assert.ok(document.querySelector('h2 span')?.textContent.includes(variant.highlight));
    assert.match(document.body.textContent, new RegExp(variant.prompt));
    assert.equal(document.querySelector('[role="tablist"]').getAttribute('aria-label'), variant.aria);
    assert.equal(document.querySelector('#root > div').classList.contains('mt-24'), variant.margin);
    assert.equal(document.querySelector('[role="tablist"]').parentElement.parentElement.classList.contains('min-w-0'), variant.margin);
    assert.equal(document.querySelector('a').getAttribute('href'), props.ctaHref);
    assert.equal(document.querySelector('a').textContent, props.ctaLabel);
    assert.deepEqual(cards(), ['c']);
    for (const [index, label] of variant.labels.entries()) {
      assert.equal(tab(index).getAttribute('aria-selected'), String(index === 1));
      assert.equal(tab(index).getAttribute('aria-label'), `${label} tab. ${index + 3} results available. No filters active.`);
    }
    checks++;

    const previousGrid = document.querySelector('[data-card]').parentElement.parentElement;
    await click(tab(0));
    assert.deepEqual(cards(), ['b', 'a'], 'Missing lookup entries are skipped without reordering cards');
    assert.equal(previousGrid.isConnected, false, 'Switching tabs remounts the keyed card grid');
    const wrappers = [...document.querySelectorAll('[data-card]')].map(node => node.parentElement);
    assert.deepEqual(wrappers.map(node => node.style.animationDelay), ['0ms', '120ms']);
    assert.ok(wrappers.every(node => node.classList.contains('motion-safe:animate-lp-fade-in')));
    assert.equal(tab(0).getAttribute('aria-selected'), 'true');
    await click(tab(0));
    assert.equal(wrappers[0].isConnected, true, 'Repeated selection retains the same grid');
    await click(tab(2));
    assert.ok(document.querySelector('[data-empty]'));
    checks++;

    await mount(Client, { ...props, showHeader: false });
    assert.equal(document.querySelector('h2'), null);
    assert.equal(document.querySelector('a'), null);
    assert.equal(document.querySelector('[role="tablist"]').parentElement.parentElement.classList.contains('mb-8'), true);
    assert.deepEqual(cards(), ['c']);
    await click(tab(0));
    assert.deepEqual(cards(), ['b', 'a']);
    checks++;

    await mount(Client, { ...props, tabs: [] });
    assert.equal(document.querySelectorAll('[role="tab"]').length, 0);
    assert.ok(document.querySelector('[data-empty]'));
    await mount(Client, { ...props, tabs: [props.tabs[0]], initialKey: variant.keys[2] });
    assert.deepEqual(cards(), ['b', 'a'], 'Absent active key falls back to first tab content');
    await render(Client, { ...props, tabs: [{ ...props.tabs[0], slugs: ['missing'] }] });
    assert.deepEqual(cards(), []);
    assert.equal(document.querySelector('[data-empty]'), null, 'A nonempty missing-card list does not become an empty-list state');
    checks++;
  }
  console.log(`${checks} latest-filter scenarios passed across post and project clients. No network requests.`);
} finally {
  await close();
}
