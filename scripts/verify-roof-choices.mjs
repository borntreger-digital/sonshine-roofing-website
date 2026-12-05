import assert from 'node:assert/strict';
import { createReactFixture } from './lib/react-fixture.mjs';

const mocks = {};
const { React, act, load, mount, render, click, close } = createReactFixture(mocks);
globalThis.FormData = window.FormData;
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
const submissions = [], redirects = [], successes = [];
let cookieReads = 0;
let nextResult = { ok: true };
mocks['next/dynamic'] = {
  __esModule: true,
  default: () => function DynamicFixture({ action }) {
    return action
      ? React.createElement('input', { type: 'hidden', name: 'cfToken', value: 'synthetic-token', readOnly: true })
      : React.createElement('p', { 'data-success': '' }, 'Success');
  },
};
mocks['@/components/media/StaticMediaProvider'] = {
  __esModule: true,
  default: ({ decorative, crop, fill, ...props }) => React.createElement('img', {
    ...props, 'data-decorative': String(Boolean(decorative)), 'data-crop': String(Boolean(crop)), 'data-fill': String(Boolean(fill)),
  }),
};
mocks['@/components/utils/SmartLink'] = { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) };
mocks['@/lib/content/site-settings-context'] = { useSiteSettings: () => ({ phone: '202-555-0100' }) };
mocks['@/components/lead-capture/useUtmParams'] = { useUtmParams: () => ({ source: 'google', medium: 'cpc', campaign: 'synthetic-campaign' }) };
mocks['@/lib/lead-capture/attribution'] = { getLeadAttributionForSubmit: () => ({ gclid: 'synthetic-click' }) };
mocks['@/lib/lead-capture/lead-id'] = { generateSriLeadId: () => 'sri_synthetic_fixture' };
mocks['@/lib/lead-capture/thank-you'] = { redirectToThankYou: payload => redirects.push(payload) };
const contact = load('lib/lead-capture/contact-lead.ts');
mocks['@/lib/lead-capture/contact-lead'] = {
  ...contact,
  parseLeadSuccessCookie: () => { cookieReads++; return { projectType: 'retail', roofAge: '0-5-years' }; },
  persistLeadSuccessCookie: payload => successes.push(payload),
  submitLead: async (payload, options) => { submissions.push({ payload, options }); return nextResult; },
};
const { RoofAgeChoices, RoofTypeChoices } = load('components/lead-capture/lead-form/RoofChoices.tsx');
const { getRoofTypeLabel } = load('components/lead-capture/lead-form/roof-type-options.ts');
const ageOptions = [
  ['0-5-years', '0-5 years'], ['5-10-years', '5-10 years'], ['10-15-years', '10-15 years'],
  ['15-20-years', '15-20 years'], ['20-plus-years', '20+ years'], ['not-sure', 'Not sure'],
];
const roofOptions = [
  ['shingle', 'Shingle', 'static:dark-shingle-roof-home'],
  ['metal', 'Metal', 'static:standing-seam-metal-roof-home'],
  ['tile', 'Tile', 'static:red-tile-roof-home'],
  ['flat', 'Flat', 'static:light-colored-flat-roof'],
];
function choice(label) {
  return [...document.querySelectorAll('button')].find(node => node.textContent.trim() === label);
}
async function input(name, value) {
  const node = document.querySelector(`[name="${name}"]`);
  assert.ok(node, `Expected field ${name}`);
  const prototype = node.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(node, value);
    node.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function fillContact() {
  for (const [name, value] of Object.entries({ firstName: 'Synthetic', lastName: 'Fixture', email: 'fixture@example.test', phone: '2025550100', address1: '1 Example Street', city: 'Sarasota', zip: '34240', notes: 'Synthetic notes' })) {
    await input(name, value);
  }
  await click(document.querySelector('[name="smsProjectConsent"][value="yes"]'));
  await click(document.querySelector('[name="smsMarketingConsent"][value="no"]'));
}
async function submit() {
  await act(async () => document.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
}
let checks = 0;
try {
  for (const [Control, options] of [[RoofAgeChoices, ageOptions], [RoofTypeChoices, roofOptions]]) {
    const changes = [];
    const props = { value: '', onChange: value => changes.push(value) };
    await mount(Control, props);
    assert.equal(document.querySelectorAll('button[aria-pressed="true"]').length, 0);
    for (const [value, label] of options) {
      const button = choice(label);
      assert.equal(button.type, 'button');
      assert.match(button.className, /focus-visible:ring-2/);
      await act(async () => button.focus());
      assert.equal(document.activeElement, button);
      await click(button);
      assert.equal(changes.at(-1), value);
      assert.equal(button.getAttribute('aria-pressed'), 'false', 'The owner supplies selection state');
      await render(Control, { ...props, value });
      assert.equal(button.getAttribute('aria-pressed'), 'true');
      assert.equal(document.querySelectorAll('button[aria-pressed="true"]').length, 1);
      await click(button);
      assert.equal(changes.at(-1), value, 'Repeated selection retains the same value');
      await render(Control, props);
      assert.equal(document.querySelectorAll('button[aria-pressed="true"]').length, 0, 'Owner reset clears selection');
    }
    checks++;
  }
  for (const [value, label, image] of roofOptions) {
    assert.equal(getRoofTypeLabel(value), label);
    const img = choice(label).querySelector('img');
    assert.equal(img.getAttribute('src'), image);
    assert.equal(img.getAttribute('alt'), '');
    assert.equal(img.dataset.decorative, 'true');
    assert.equal(img.dataset.crop, 'true');
    assert.equal(img.dataset.fill, 'true');
    assert.equal(img.getAttribute('sizes'), '(min-width: 768px) 320px, 100vw');
  }
  assert.equal(getRoofTypeLabel(''), null);
  await mount(RoofAgeChoices, { value: '', onChange() {}, error: 'Choose an age' });
  assert.match(document.body.textContent, /Choose an age/);
  await render(RoofAgeChoices, { value: 'not-sure', onChange() {} });
  assert.doesNotMatch(document.body.textContent, /Choose an age/);
  checks++;

  for (const name of ['SimpleLeadForm', 'EvenSimplerLeadForm']) {
    const Form = load(`components/lead-capture/lead-form/${name}.tsx`).default;
    const simple = name === 'SimpleLeadForm';
    const props = simple ? { selectableProjectTypes: ['repair'] } : { projectType: 'maintenance', page: '/landing/fixture', title: 'Fixture form', submitLabel: 'Fixture request' };
    for (const [roofType, roofLabel] of [...roofOptions, ['', null]]) {
      cookieReads = 0;
      submissions.length = redirects.length = successes.length = 0;
      nextResult = { ok: true };
      await mount(Form, { ...props, ...(!simple ? { copyStyle: Boolean(roofType) } : {}) });
      assert.equal(cookieReads, simple ? 1 : 0);
      assert.equal(document.querySelector('[data-success]'), null, 'Cookie metadata does not replace the idle form');
      assert.equal(document.querySelectorAll('button[aria-pressed="true"]').length, 0);
      if (simple) {
        const project = [...document.querySelectorAll('h4')].find(node => node.textContent === 'Roof Repair');
        await click(project?.closest('button'));
      } else {
        assert.equal(document.querySelector('h2').textContent, 'Fixture form');
        assert.equal(document.querySelector('[type="submit"]').textContent, 'Fixture request');
        assert.equal(document.querySelector('h4'), null);
      }
      await fillContact();
      if (roofType) {
        await click(choice('10-15 years'));
        await click(choice(roofLabel));
      }
      await submit();
      assert.equal(submissions.length, 1, `${name} submits a synthetic fixture`);
      const { payload, options } = submissions[0];
      assert.equal(payload.details.projectType, simple ? 'repair' : 'maintenance');
      assert.equal(payload.details.roofType, roofType || 'Not provided');
      assert.equal(payload.details.roofTypeLabel, roofLabel || 'Not provided');
      assert.equal(payload.details.roofAge, roofType ? '10-15-years' : 'Not provided');
      assert.equal(payload.details.roofAgeLabel, roofType ? '10-15 years' : 'Not provided');
      assert.equal(payload.details.notes, roofType ? `Synthetic notes\n\nRoof type: ${roofLabel}` : 'Synthetic notes');
      assert.equal(payload.source.page, simple ? '/contact-us' : '/landing/fixture');
      assert.equal(payload.source.gclid, 'synthetic-click');
      assert.equal(payload.source.utm_campaign, 'synthetic-campaign');
      assert.equal(payload.lead_source, 'google_ads');
      assert.equal(payload.antiSpam.cfToken, 'synthetic-token');
      assert.equal(payload.smsConsent.projectSms, 'yes');
      assert.equal(payload.smsConsent.marketingSms, 'no');
      assert.equal(options.gtmEvent.projectType, payload.details.projectType);
      assert.deepEqual(options.metaPixelEvents, ['Lead', 'Contact']);
      assert.equal(redirects[0], payload);
      assert.equal(successes[0].roofTypeLabel, roofLabel || undefined);
      checks++;
    }

    await mount(Form, props);
    await fillContact();
    nextResult = { ok: false, error: 'Synthetic rejection', fieldErrors: { roofAge: ['Choose an age'] } };
    // Suppress only the expected application log from this mocked failure.
    const originalError = console.error;
    console.error = (...args) => {
      if (args[0] !== 'Lead submission failed') originalError(...args);
    };
    try { await submit(); } finally { console.error = originalError; }
    assert.match(document.body.textContent, /Choose an age/);
    await click(choice('Not sure'));
    assert.doesNotMatch(document.body.textContent, /Choose an age/);
    assert.equal(choice('Not sure').getAttribute('aria-pressed'), 'true');
    checks++;
  }
  console.log(`${checks} roof-choice scenarios passed: controlled values/reset, focus, images, both forms, mocked payloads, consent, attribution and age errors. No network requests.`);
} finally {
  await close();
}
