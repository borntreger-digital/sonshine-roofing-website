import assert from 'node:assert/strict';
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

const { NAV_MAIN, NAV_COMPANY, NAV_SERVICES, NAV_RESOURCES } = load('lib/routes.ts');
const { NavMenu } = load('components/global-nav/header/NavMenu.tsx');
const Footer = load('components/global-nav/footer/Footer.tsx').default;
const services = plannedNavigation[1].children.map(({ label, href }) => ({ navLabel: label, href }));
const expectedResources = [
  ['/project', 'Project Gallery'], ['/video-library', 'Video Library'], ['/blog', 'Blog'],
  ['/roofing-glossary', 'Roofing Glossary'], ['/faq', 'FAQ'],
  ['/homeowner-referral-program', 'Referral Program'], ['/financing', 'Financing'],
];
const links = (element, selector = 'ul a') => [...element.querySelectorAll(selector)].map(node => [node.getAttribute('href'), node.textContent]);

try {
  assert.deepEqual(NAV_MAIN, plannedNavigation, 'Fallback navigation matches the planned published tree');
  assert.deepEqual(NAV_COMPANY.map(item => item.label), ['Home', 'About', 'Contact']);
  assert.deepEqual(NAV_SERVICES.map(item => item.label), services.map(item => item.navLabel));
  assert.deepEqual(NAV_RESOURCES.map(({ href, label }) => [href, label]), expectedResources);

  for (const transparent of [false, true]) {
    await mount(NavMenu, { transparent, navigation: plannedNavigation });
    const desktop = document.querySelector('nav > ul');
    assert.deepEqual([...desktop.children].map(item => item.firstElementChild.textContent), plannedNavigation.map(item => item.label));
    assert.equal(desktop.querySelectorAll('a[href="/project"]').length, 1);
    assert.equal(desktop.querySelectorAll('a svg').length, 0, 'Top-level desktop links have no decorative icons');
    assert.equal(desktop.querySelectorAll('button svg').length, 2, 'Both dropdown indicators remain');
    for (const label of ['Roofing Services', 'Resources']) {
      await click([...desktop.querySelectorAll('button')].find(node => node.textContent === label));
      const submenu = desktop.querySelector('li > div ul');
      assert.equal(submenu.querySelectorAll('svg').length, 0, 'Leaf links have neither leading icons nor trailing arrows');
      assert.deepEqual(links(submenu, 'a'), plannedNavigation.find(item => item.label === label).children.map(({ href, label }) => [href, label]));
    }
  }

  const duplicated = structuredClone(plannedNavigation);
  duplicated[3].children.push({ label: 'Project Gallery', href: '/project' }, { label: 'Financing', href: '/financing' });
  for (const navigation of [plannedNavigation, duplicated, []]) {
    await mount(Footer, { navigation, services });
    const columns = document.querySelector('nav[aria-label="Footer"]').children;
    assert.deepEqual(links(columns[0]), [['/', 'Home'], ['/about-sonshine-roofing', 'About'], ['/contact-us', 'Contact']]);
    assert.deepEqual(links(columns[1]), plannedNavigation[1].children.map(({ href, label }) => [href, label]));
    assert.equal(columns[2].querySelector('h3').textContent, 'Resources');
    assert.deepEqual(links(columns[2]), expectedResources, 'Footer combines top-level and grouped links exactly once');
  }
  console.log('Verified planned CMS/fallback navigation, desktop icons and dropdown indicators, and footer composition/deduplication.');
} finally {
  await close();
}
