import assert from 'node:assert/strict';
import { createReactFixture } from './lib/react-fixture.mjs';

const mocks = {};
const { React, act, load, mount, click, close } = createReactFixture(mocks);
globalThis.FormData = window.FormData;
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
const submissions = [], redirects = [], successes = [];
let verificationToken = 'synthetic-token';
let onVerificationToken;
let nextResult = { ok: true };
mocks['next/dynamic'] = {
  __esModule: true,
  default: () => function DynamicFixture({ action, onTokenChange }) {
    onVerificationToken = onTokenChange;
    return action
      ? React.createElement('input', { type: 'hidden', name: 'cfToken', value: verificationToken, readOnly: true })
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
mocks['@/lib/content/site-settings-context'] = { useSiteSettings: () => ({ phone: '202-555-0100', phoneHref: 'tel:+12025550100' }) };
mocks['@/components/lead-capture/useUtmParams'] = { useUtmParams: () => ({ source: 'google', medium: 'cpc', campaign: 'synthetic-campaign' }) };
mocks['@/lib/lead-capture/attribution'] = { getLeadAttributionForSubmit: () => ({ gclid: 'synthetic-click' }) };
let generatedIds = 0;
mocks['@/lib/lead-capture/lead-id'] = { generateSriLeadId: () => `sri_synthetic_fixture_${generatedIds++}` };
mocks['@/lib/lead-capture/thank-you'] = { redirectToThankYou: payload => redirects.push(payload) };
const contact = load('lib/lead-capture/contact-lead.ts');
mocks['@/lib/lead-capture/contact-lead'] = {
  ...contact,
  persistLeadSuccessCookie: payload => successes.push(payload),
  submitLead: async (payload, options) => { submissions.push({ payload, options }); return nextResult; },
};

mocks['next/navigation'] = { usePathname: () => '/' };
mocks['./useLeadVerification'] = { useLeadVerification: () => ({
  active: false, state: 'ready', waiting: false, timedOut: false, generation: 0,
  activate() {}, cancel() {}, reset() {}, onStateChange() {}, onTokenChange() {},
  runWhenVerified(callback) { callback(verificationToken); },
}) };
async function input(name, value) {
  const node = document.querySelector(`[name="${name}"]`);
  assert.ok(node, `Expected field ${name}`);
  const prototype = node.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(node, value);
    node.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function fillContact(address = true) {
  const fields = { firstName: 'Synthetic', lastName: 'Fixture', email: 'fixture@example.test', phone: '2025550100' };
  if (address) Object.assign(fields, { address1: '1 Example Street', city: 'Sarasota', zip: '34240', notes: 'Synthetic notes' });
  for (const [name, value] of Object.entries(fields)) await input(name, value);
  await click(document.querySelector('[name="smsProjectConsent"][value="yes"]'));
  await click(document.querySelector('[name="smsMarketingConsent"][value="no"]'));
}
async function submit() {
  const originalError = console.error;
  console.error = (...args) => { if (args[0] !== 'Lead submission failed') originalError(...args); };
  try {
    await act(async () => document.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  } finally { console.error = originalError; }
}
const choose = value => click(document.querySelector(`[name="projectType"][value="${value}"]`));
const projectTypes = ['repair', 'retail', 'inspection', 'something-else'];
const selectProps = { project: { mode: 'select', options: projectTypes }, sourcePage: '/contact-us' };
function resetResults() { submissions.length = redirects.length = successes.length = 0; nextResult = { ok: true }; }
let checks = 0;
try {
  const Form = load('components/lead-capture/lead-form/ContactLeadForm.tsx').default;
  const { isProjectType } = load('lib/lead-capture/project-type.ts');
  for (const value of projectTypes) assert.ok(isProjectType(value));
  for (const value of ['', 'maintenance', 'unknown', 'toString', null, undefined]) assert.equal(isProjectType(value), false);
  const routeCases = [
    ...projectTypes.map(projectType => ({ projectType, props: selectProps })),
    ...[
      ['/roof-repair', 'repair'], ['/roof-replacement-sarasota-fl', 'retail'], ['/roof-inspection', 'inspection'],
      ['/landing/roof-repair', 'repair'], ['/landing/roof-replacement', 'retail'], ['/landing/financing', 'retail'],
    ].map(([sourcePage, projectType]) => ({ projectType, props: { project: { mode: 'fixed', value: projectType }, sourcePage } })),
  ];
  for (const { projectType, props } of routeCases) {
    resetResults(); await mount(Form, props);
    assert.equal(document.querySelector('[name="roofAge"], [name="roofType"]'), null);
    assert.doesNotMatch(document.body.textContent, /How old is your roof|What type of roof/);
    if (props.project.mode === 'select') {
      assert.equal(document.querySelector('[name="projectType"]:checked'), null);
      assert.equal(document.querySelectorAll('[name="projectType"]').length, 4);
      await choose(projectType);
      assert.equal(document.querySelectorAll('[name="projectType"]:checked').length, 1);
    } else assert.equal(document.querySelector('[name="projectType"]'), null);
    await fillContact(); await submit();
    assert.equal(submissions.length, 1);
    const { payload, options } = submissions[0];
    assert.equal(payload.details.projectType, projectType);
    for (const key of ['roofAge', 'roofAgeLabel', 'roofType', 'roofTypeLabel', 'helpTopics', 'helpTopicLabels', 'helpSummary', 'preferredContact', 'bestTime', 'bestTimeLabel']) assert.equal(key in payload.details, false);
    assert.equal(payload.details.notes, 'Synthetic notes');
    assert.equal(payload.source.page, props.sourcePage);
    assert.equal(payload.source.gclid, 'synthetic-click');
    assert.equal(payload.lead_source, 'google_ads');
    assert.equal(payload.antiSpam.cfToken, verificationToken);
    assert.equal(payload.address.state, 'FL');
    assert.equal(payload.address.address2, null);
    assert.equal(payload.smsConsent.projectSms, 'yes'); assert.equal(payload.smsConsent.marketingSms, 'no');
    assert.equal(options.gtmEvent.project_type, projectType);
    assert.equal('helpTopics' in options.gtmEvent, false);
    assert.equal('helpTopics' in successes[0], false);
    assert.equal('helpTopicLabels' in successes[0], false);
    assert.deepEqual(options.metaPixelEvents, ['Lead', 'Contact']);
    assert.equal(successes[0].projectType, projectType); assert.deepEqual(redirects, [payload]);
    checks++;
  }
  for (const [raw, expected] of [['   ', null], ['  Unit 2B  ', 'Unit 2B']]) {
    resetResults(); await mount(Form, selectProps); await fillContact(); await choose('repair');
    await input('address2', raw); await submit();
    assert.equal(submissions[0].payload.address.address2, expected);
    checks++;
  }
  resetResults(); await mount(Form, selectProps); await fillContact(); await submit();
  assert.equal(submissions.length, 0, 'Service selection is required even when all contact fields are complete');
  assert.equal(document.activeElement.name, 'projectType');
  assert.match(document.body.textContent, /Choose how we can help/);
  await choose('something-else'); await submit(); assert.equal(submissions.length, 1);
  checks++;

  resetResults(); await mount(Form, selectProps); await fillContact(); await choose('repair');
  nextResult = { ok: false, error: 'Synthetic rejection', fieldErrors: { 'details.projectType': ['Choose a service'] } };
  await submit(); assert.equal(redirects.length, 0); assert.equal(successes.length, 0);
  assert.equal(document.activeElement.name, 'projectType');
  assert.match(document.body.textContent, /Choose a service/);
  await choose('inspection'); assert.doesNotMatch(document.body.textContent, /Choose a service/);
  nextResult = { ok: true }; await submit(); assert.equal(redirects.length, 1); checks++;

  resetResults(); verificationToken = ''; await mount(Form, selectProps); await fillContact(); await choose('retail'); await submit();
  assert.equal(submissions.length, 0); assert.equal(document.activeElement, document.querySelector('[role="alert"]'));
  verificationToken = 'synthetic-token'; await act(async () => onVerificationToken(verificationToken));
  assert.equal(submissions.length, 0); await submit(); assert.equal(submissions.length, 1); checks++;

  const Hero = load('components/lead-capture/lead-form/EstimateRequestForm.tsx').default;
  for (const projectType of projectTypes) {
    resetResults(); await mount(Hero); await fillContact(false);
    assert.equal(document.querySelector('[name="projectType"]:checked'), null);
    const group = document.querySelector('[name="projectType"]').closest('fieldset');
    assert.equal(group.querySelector('img'), null); assert.equal(group.querySelector('p'), null, 'Compact choices have no subtitles');
    await submit(); assert.equal(submissions.length, 0);
    // A browser-restored radio choice must be read from FormData even without a React change event.
    document.querySelector(`[name="projectType"][value="${projectType}"]`).checked = true;
    await submit(); assert.equal(submissions.length, 1);
    const { payload, options } = submissions[0];
    assert.equal(payload.details.projectType, projectType); assert.equal(options.gtmEvent.project_type, projectType);
    assert.equal('helpTopics' in options.gtmEvent, false);
    assert.equal('helpTopics' in successes[0], false);
    assert.equal('helpTopicLabels' in successes[0], false);
    assert.equal(successes[0].projectType, projectType);
    assert.deepEqual(payload.address, { address1: 'Not provided', address2: null, city: 'Not provided', state: 'Not provided', zip: 'Not provided' });
    for (const key of ['roofAge', 'roofType', 'amount', 'helpTopics', 'helpTopicLabels', 'helpSummary', 'preferredContact', 'bestTime', 'bestTimeLabel']) assert.equal(key in payload.details, false);
    assert.equal(payload.details.notes, 'Not provided');
    assert.deepEqual(redirects, [payload]); checks++;
  }
  resetResults(); await mount(Hero); await fillContact(false); await choose('repair');
  nextResult = { ok: false, error: 'Synthetic temporary failure' }; await submit(); await submit();
  assert.equal(submissions.length, 2); assert.equal(submissions[0].payload.sri_lead_id, submissions[1].payload.sri_lead_id, 'Unchanged retries preserve the ID');
  assert.equal(redirects.length, 0); assert.equal(successes.length, 0);
  await choose('inspection'); await submit();
  assert.notEqual(submissions[2].payload.sri_lead_id, submissions[1].payload.sri_lead_id, 'A service change creates a distinct draft/ID'); checks++;

  // Exercise the real QuickQuote bridge with a local vendor stub and mocked configuration.
  globalThis.MutationObserver = window.MutationObserver;
  mocks['@/components/utils/SitePhoneLink'] = { __esModule: true, default: () => null };
  const bridgeEvents = [];
  mocks['@/lib/telemetry/gtm'] = { pushToDataLayer: event => bridgeEvents.push(event) };
  window.QuickQuote = { render() { document.getElementById('quickquote-web-form').innerHTML = '<div data-qq-fallback>Fixture</div>'; } };
  globalThis.fetch = async url => {
    const parsed = new URL(url);
    assert.equal(parsed.pathname, '/api/contractor-config');
    return Response.json({ contractorID: parsed.searchParams.get('contractorId') });
  };
  const QuickQuote = load('components/lead-capture/quickquote/QuickQuoteWebForm.tsx').default;
  const { LEAD_CONVERSION_VALUES: values } = load('lib/lead-capture/conversion-values.ts');
  await mount(QuickQuote);
  await act(async () => window.dataLayer.push({ event: 'qq_form_submit_success', lead_id: 'synthetic-quote' }));
  const ads = bridgeEvents.filter(event => event.event === 'ads_lead_submit');
  assert.equal(ads.length, 1); assert.equal(ads[0].project_type, 'retail');
  assert.equal(ads[0].conversion_value, values.retail);
  assert.equal('current_roof_type' in ads[0], false); assert.equal('roof_age_bucket' in ads[0], false);
  await act(async () => window.dataLayer.push({ event: 'qq_form_submit_success', lead_id: 'synthetic-quote' }));
  assert.equal(bridgeEvents.filter(event => event.event === 'ads_lead_submit').length, 1);
  checks++;
  console.log(`${checks} project-form and QuickQuote scenarios passed: required choices, compact hero, payloads, attribution, validation, retry IDs and shared values. No network requests.`);
} finally { await close(); }
