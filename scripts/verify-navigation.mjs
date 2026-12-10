import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createReactFixture } from './lib/react-fixture.mjs';
import { plannedNavigation } from './fixtures/navigation.mjs';

const mocks = {};
const fixture = createReactFixture(mocks);
const { React, load, mount, click, close } = fixture;
const link = ({ children, ...props }) => React.createElement('a', props, children);
mocks['@/components/utils/SmartLink'] = { __esModule: true, default: link };
mocks['@/components/media/StaticImage'] = { __esModule: true, default: () => null };
mocks['@/components/media/StaticMediaProvider'] = { __esModule: true, default: () => null };
mocks['next/dynamic'] = { __esModule: true, default: () => () => null };
mocks['next/navigation'] = { usePathname: () => '/roof-repair' };
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
window.HTMLDialogElement.prototype.close = function () { this.open = false; };
window.scrollTo = () => {};
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

const { NAV_MAIN, NAV_COMPANY, NAV_SERVICES, NAV_RESOURCES, normalizeHeaderNavigation } = load('lib/routes.ts');
const { NavMenu } = load('components/global-nav/header/NavMenu.tsx');
const Footer = load('components/global-nav/footer/Footer.tsx').default;
const plannedServices = plannedNavigation.find(item => item.label === 'Roofing Services');
const plannedResources = plannedNavigation.find(item => item.label === 'Resources');
const plannedGallery = plannedNavigation.find(item => item.label === 'Project Gallery');
const services = plannedServices.children.map(({ label, href }) => ({ navLabel: label, href }));
const expectedHeaderOrder = ['Roofing Services', 'Resources', 'About', 'Project Gallery', 'Financing', 'Contact'];
const expectedResources = [
  ['/project', 'Project Gallery'], ['/video-library', 'Video Library'], ['/blog', 'Blog'],
  ['/roofing-glossary', 'Roofing Glossary'], ['/faq', 'FAQ'],
  ['/homeowner-referral-program', 'Referral Program'], ['/financing', 'Financing'],
];
const links = (element, selector = 'ul a') => [...element.querySelectorAll(selector)].map(node => [node.getAttribute('href'), node.textContent]);
const legacyNavigation = ['About', 'Roofing Services', 'Resources', 'Financing', 'Contact'].map(label => structuredClone(plannedNavigation.find(item => item.label === label)));
const legacyResources = legacyNavigation.find(item => item.label === 'Resources');
legacyResources.label = 'Our Work';
legacyResources.children = [plannedGallery, ...legacyResources.children.filter(item => item.label !== 'Referral Program')];
legacyNavigation.find(item => item.label === 'Roofing Services').children.push({ label: 'Referral Program', href: '/homeowner-referral-program' });
const partiallyMigrated = structuredClone(plannedNavigation).reverse();
partiallyMigrated.find(item => item.label === 'Roofing Services').children.push({ label: 'Referral Program', href: '/homeowner-referral-program' });
partiallyMigrated.find(item => item.label === 'Resources').children.unshift({ label: 'Project Gallery', href: '/project' });
const snapshotPath = new URL('../.generated/locations.json', import.meta.url);
const snapshotNavigation = existsSync(snapshotPath) ? JSON.parse(readFileSync(snapshotPath, 'utf8')).navigation : null;
const headerInputs = [legacyNavigation, plannedNavigation, partiallyMigrated, undefined, ...(snapshotNavigation ? [snapshotNavigation] : [])];
const headerProps = { homeHref: '/', phoneDisplay: '(941) 555-0123', brandName: 'Fixture Roofing', logoSrc: '/logo.svg', logoAlt: 'Fixture Roofing' };

try {
  assert.deepEqual(NAV_MAIN, plannedNavigation, 'Fallback navigation matches the planned published tree');
  assert.deepEqual(NAV_MAIN.map(item => item.label), expectedHeaderOrder);
  assert.deepEqual(NAV_COMPANY.map(item => item.label), ['Home', 'About', 'Contact']);
  assert.deepEqual(NAV_SERVICES.map(item => item.label), services.map(item => item.navLabel));
  assert.deepEqual(NAV_RESOURCES.map(({ href, label }) => [href, label]), expectedResources);

  const custom = structuredClone(legacyNavigation);
  custom.unshift({ label: 'Custom destination', href: '/custom', tracking: 'custom-root' });
  custom.push({ label: 'Another custom destination', href: '/another' });
  custom.find(item => item.label === 'Our Work').children[0].href = '/project?view=recent#gallery';
  custom.find(item => item.label === 'Our Work').description = 'Resource metadata';
  const customReferral = custom.find(item => item.label === 'Roofing Services').children.find(item => item.label === 'Referral Program');
  customReferral.href = '/homeowner-referral-program?source=menu';
  customReferral.tracking = 'preserved-referral';
  custom.find(item => item.label === 'Our Work').children.push({ label: 'Custom resource', href: '/resource' });
  const originalCustom = structuredClone(custom);
  const normalizedCustom = normalizeHeaderNavigation(custom);
  assert.deepEqual(custom, originalCustom, 'Header normalization does not mutate source navigation');
  assert.deepEqual(normalizedCustom.slice(0, 6).map(item => item.label), expectedHeaderOrder);
  assert.deepEqual(normalizedCustom.slice(6), [custom[0], custom.at(-1)], 'Custom root items retain their relative order and metadata');
  assert.equal(normalizedCustom.find(item => item.label === 'Project Gallery').href, '/project?view=recent#gallery');
  const customResources = normalizedCustom.find(item => item.label === 'Resources');
  assert.equal(customResources.description, 'Resource metadata');
  assert.equal(customResources.children.at(-2).href, '/resource');
  assert.deepEqual(customResources.children.at(-1), customReferral, 'Moving Referral preserves its configured destination and metadata');
  assert.deepEqual(normalizeHeaderNavigation(normalizedCustom), normalizedCustom);
  const duplicatedHeader = structuredClone(plannedNavigation);
  duplicatedHeader.find(item => item.label === 'Resources').children.unshift({ label: 'Project Gallery', href: '/project' });
  assert.deepEqual(normalizeHeaderNavigation(duplicatedHeader), plannedNavigation, 'Already-promoted Gallery is removed from the dropdown without duplicating it');

  for (const navigation of headerInputs) for (const transparent of [false, true]) {
    const source = navigation ?? NAV_MAIN;
    const original = structuredClone(source);
    const normalized = normalizeHeaderNavigation(source);
    assert.deepEqual(normalizeHeaderNavigation(normalized), normalized, 'Header normalization is idempotent');
    const sourceServices = source.find(item => item.label === 'Roofing Services');
    assert.deepEqual(normalized.find(item => item.label === 'Roofing Services'), { ...sourceServices, children: sourceServices.children.filter(item => item.label !== 'Referral Program') }, 'Only Referral moves out of Roofing Services');
    const resourceItems = normalized.find(item => item.label === 'Resources').children;
    assert.deepEqual(resourceItems, plannedResources.children, 'Resources keeps its content order with Referral appended once');
    assert.equal(normalized.flatMap(item => [item, ...(item.children ?? [])]).filter(item => item.label === 'Referral Program').length, 1);
    assert.deepEqual(source, original, 'Source snapshots and fallbacks stay unchanged');
    await mount(NavMenu, { ...headerProps, transparent, navigation });
    const desktop = document.querySelector('nav > ul');
    assert.deepEqual([...desktop.children].map(item => item.firstElementChild.textContent), expectedHeaderOrder);
    assert.equal(desktop.querySelectorAll('a[href="/project"]').length, 1);
    assert.equal(desktop.querySelectorAll('a svg').length, 0, 'Top-level desktop links have no decorative icons');
    assert.equal(desktop.querySelectorAll('button svg').length, 2, 'Both dropdown indicators remain');
    for (const label of ['Roofing Services', 'Resources']) {
      await click([...desktop.querySelectorAll('button')].find(node => node.textContent === label));
      const submenu = desktop.querySelector('li > div ul');
      assert.equal(submenu.querySelectorAll('svg').length, 0, 'Leaf links have neither leading icons nor trailing arrows');
      assert.deepEqual(links(submenu, 'a'), normalized.find(item => item.label === label).children.map(({ href, label }) => [href, label]));
      assert.equal(submenu.querySelectorAll('a[href="/homeowner-referral-program"]').length, label === 'Resources' ? 1 : 0);
    }
    await click([...document.querySelectorAll('button')].find(node => node.textContent === 'Menu'));
    const mobile = document.getElementById('mobile-nav-content');
    assert.deepEqual([...mobile.querySelectorAll('li')].map(item => item.textContent.trim()), ['Home', ...expectedHeaderOrder]);
    assert.equal(mobile.querySelectorAll('a[href="/project"]').length, 1);
    await click([...mobile.querySelectorAll('button')].find(node => node.textContent === 'Resources'));
    assert.deepEqual(links(mobile), normalized.find(item => item.label === 'Resources').children.map(({ href, label }) => [href, label]));
    assert.equal(mobile.querySelectorAll('a[href="/project"]').length, 0, 'Mobile Resources has no duplicate Gallery');
    assert.equal(mobile.querySelectorAll('a[href="/homeowner-referral-program"]').length, 1);
    await click([...document.querySelectorAll('dialog button')].find(node => node.textContent.trim() === 'Back'));
    await click([...mobile.querySelectorAll('button')].find(node => node.textContent === 'Roofing Services'));
    assert.equal(mobile.querySelectorAll('a[href="/homeowner-referral-program"]').length, 0, 'Mobile Roofing Services no longer includes Referral');
  }

  const duplicated = structuredClone(plannedNavigation);
  duplicated.find(item => item.label === 'Resources').children.push({ label: 'Project Gallery', href: '/project' }, { label: 'Financing', href: '/financing' });
  for (const navigation of [plannedNavigation, duplicated, []]) {
    await mount(Footer, { navigation, services });
    const columns = document.querySelector('nav[aria-label="Footer"]').children;
    assert.deepEqual(links(columns[0]), [['/', 'Home'], ['/about-sonshine-roofing', 'About'], ['/contact-us', 'Contact']]);
    assert.deepEqual(links(columns[1]), plannedServices.children.map(({ href, label }) => [href, label]));
    assert.equal(columns[2].querySelector('h3').textContent, 'Resources');
    assert.deepEqual(links(columns[2]), expectedResources, 'Footer combines top-level and grouped links exactly once');
  }
  console.log(`Verified exact header order and Referral relocation for legacy, migrated, partial and fallback navigation${snapshotNavigation ? ', including the current local snapshot' : ''}; desktop/mobile rendering, idempotence, custom metadata and unchanged footer composition passed.`);
} finally {
  await close();
}
