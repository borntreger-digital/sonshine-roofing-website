import assert from 'node:assert/strict';
import { createReactFixture } from './lib/react-fixture.mjs';

const mocks = {};
const { React, act, load, mount, close } = createReactFixture(mocks);
globalThis.FormData = window.FormData;
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
const submissions = [], redirects = [], routerVisits = [];
const query = new URLSearchParams('rating=2&utm_source=google&utm_medium=cpc&utm_campaign=synthetic');
let nextResult = { ok: true };
mocks['next/navigation'] = { useSearchParams: () => query, useRouter: () => ({ push: path => routerVisits.push(path) }) };
mocks['@/components/lead-capture/Turnstile'] = { __esModule: true, default: ({ action }) => React.createElement('input', { type: 'hidden', name: 'cfToken', value: 'synthetic-token', readOnly: true, 'data-action': action || 'lead' }) };
mocks['@/components/utils/SmartLink'] = { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) };
mocks['@/components/lead-capture/useUtmParams'] = { useUtmParams: () => ({ source: 'google', medium: 'cpc', campaign: 'synthetic' }) };
mocks['@/lib/lead-capture/attribution'] = { getLeadAttributionForSubmit: () => ({ gclid: 'synthetic-click' }) };
mocks['@/lib/lead-capture/lead-id'] = { generateSriLeadId: () => 'sri_synthetic_support' };
mocks['@/lib/lead-capture/thank-you'] = { redirectToThankYou: payload => redirects.push(payload) };
const contact = load('lib/lead-capture/contact-lead.ts');
mocks['@/lib/lead-capture/contact-lead'] = { ...contact, submitLead: async (payload, options) => { submissions.push({ payload, options }); return nextResult; } };
const Referral = load('components/lead-capture/referral/ReferralForm.tsx').default;
const Feedback = load('components/lead-capture/feedback/TellUsWhyForm.tsx').default;
async function input(name, value) {
  const node = document.querySelector(`[name="${name}"]`);
  assert.ok(node, `Expected field ${name}`);
  const prototype = node.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(node, value);
    node.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function fill(values) { for (const [name, value] of Object.entries(values)) await input(name, value); }
async function consent(projectSms = 'yes', marketingSms = 'no') {
  for (const [name, value] of [['smsProjectConsent', projectSms], ['smsMarketingConsent', marketingSms]]) {
    await act(async () => document.querySelector(`[name="${name}"][value="${value}"]`).click());
  }
}
async function submit() { await act(async () => document.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))); }
async function reset(Form) { submissions.length = redirects.length = routerVisits.length = 0; nextResult = { ok: true }; await mount(Form); }
const referrer = { referrerFirstName: 'Synthetic', referrerLastName: 'Referrer', referrerEmail: 'referrer@example.test', referrerPhone: '2025550100', homeownerFirstName: 'Sample', homeownerLastName: 'Homeowner', homeownerPhone: '2025550199' };
const identity = { firstName: 'Synthetic', lastName: 'Feedback', email: 'feedback@example.test', phone: '2025550100' };
function sharedPayload(payload) {
  assert.equal(payload.version, 'v2');
  assert.equal(payload.sri_lead_id, 'sri_synthetic_support');
  assert.equal(payload.source.gclid, 'synthetic-click');
  assert.equal(payload.source.utm_source, 'google');
  assert.equal(payload.source.utm_medium, 'cpc');
  assert.equal(payload.source.utm_campaign, 'synthetic');
  assert.equal(payload.antiSpam.cfToken, 'synthetic-token');
}
let checks = 0;
try {
  await reset(Referral);
  assert.equal(document.querySelector('[data-form-card] h2').textContent, 'Submit a Referral');
  assert.ok(document.querySelector('[data-form-card] h2').parentElement.classList.contains('bg-sky-50'));
  assert.equal(document.querySelector('[data-form-card] h2 svg'), null);
  await submit();
  assert.equal(submissions.length, 0);
  assert.match(document.body.textContent, /Enter the homeowner first name/);
  await fill(referrer);
  await consent();
  document.querySelector('[name="cfToken"]').value = '';
  await submit();
  assert.equal(submissions.length, 0);
  assert.match(document.body.textContent, /Reload the page or call/);
  checks++;

  await reset(Referral);
  await fill(referrer);
  await consent();
  nextResult = { ok: false, error: 'Synthetic unavailable service', fieldErrors: { 'contact.email': ['Synthetic email rejection'] } };
  await submit();
  assert.equal(redirects.length, 0);
  assert.match(document.body.textContent, /Synthetic email rejection/);
  assert.equal(document.querySelector('[name="referrerEmail"]').getAttribute('aria-invalid'), 'true');
  assert.equal(document.querySelector('[type="submit"]').disabled, false);
  await input('referrerEmail', 'retry@example.test');
  nextResult = { ok: true };
  await submit();
  const referral = submissions.at(-1);
  sharedPayload(referral.payload);
  assert.equal(referral.payload.formType, 'referral');
  assert.equal(referral.payload.details.projectType, 'retail');
  assert.equal(referral.payload.source.page, '/homeowner-referral-program');
  assert.equal(referral.payload.contact.firstName, 'Synthetic');
  assert.equal(referral.payload.contact.email, 'retry@example.test');
  assert.deepEqual(Object.keys(referral.payload.details).sort(), ['notes', 'projectType', 'referredHomeowner']);
  assert.equal(referral.payload.details.notes, 'Not provided');
  assert.equal(referral.payload.details.referredHomeowner.firstName, 'Sample');
  assert.equal(referral.payload.details.referredHomeowner.lastName, 'Homeowner');
  for (const key of ['address1', 'address2', 'city', 'state', 'zip']) assert.equal(referral.payload.details.referredHomeowner[key], 'Not provided');
  assert.equal(referral.payload.smsConsent.projectSms, 'yes');
  assert.equal(referral.payload.smsConsent.marketingSms, 'no');
  assert.deepEqual(referral.options, { contactReadyCookie: false, gtmEvent: { event: 'referral_submitted', project_type: 'retail', page: '/homeowner-referral-program' }, metaPixelEvents: 'Lead' });
  assert.deepEqual(redirects, [referral.payload]);
  assert.equal(document.querySelector('[data-action="referral"]')?.value, 'synthetic-token');
  checks++;

  await reset(Referral);
  await fill({ ...referrer, homeownerAddress1: '1 Example Street', homeownerAddress2: 'Unit A', homeownerCity: 'Sarasota', homeownerState: 'fl', homeownerZip: '34240', notes: 'Synthetic referral notes' });
  await consent();
  await submit();
  const homeowner = submissions[0].payload.details.referredHomeowner;
  assert.equal(homeowner.address1, '1 Example Street');
  assert.equal(homeowner.address2, 'Unit A');
  assert.equal(homeowner.city, 'Sarasota');
  assert.equal(homeowner.state, 'FL');
  assert.equal(homeowner.zip, '34240');
  assert.equal(submissions[0].payload.details.notes, 'Synthetic referral notes');
  checks++;

  for (const projectSms of ['yes', 'no']) for (const marketingSms of ['yes', 'no']) {
    await reset(Referral); await fill(referrer);
    assert.equal(document.querySelectorAll('[name="smsProjectConsent"]:checked, [name="smsMarketingConsent"]:checked').length, 0);
    await submit(); assert.equal(submissions.length, 0);
    assert.equal(document.activeElement.name, 'smsProjectConsent');
    await consent(projectSms, marketingSms);
    await input('notes', '   '); await input('homeownerAddress2', '   ');
    nextResult = { ok: false, error: 'Synthetic retry' }; await submit();
    assert.equal(document.querySelector('[name="smsProjectConsent"]:checked').value, projectSms);
    assert.equal(document.querySelector('[name="smsMarketingConsent"]:checked').value, marketingSms);
    nextResult = { ok: true }; await submit();
    assert.equal(submissions.at(-1).payload.smsConsent.projectSms, projectSms);
    assert.equal(submissions.at(-1).payload.smsConsent.marketingSms, marketingSms);
    assert.equal(submissions.at(-1).payload.details.notes, 'Not provided');
    assert.equal(submissions.at(-1).payload.details.referredHomeowner.address2, 'Not provided');
    const card = document.querySelector('[data-form-card]');
    const disclosure = document.querySelector('[data-form-disclosures]');
    assert.ok(disclosure && !card.contains(disclosure));
    assert.ok(disclosure.querySelector('a[href="/sms-terms-and-conditions"]'));
    assert.match(document.body.textContent, /messages about this referral/);
    checks++;
  }

  await reset(Feedback);
  assert.equal(document.querySelector('[name="smsProjectConsent"], [name="smsMarketingConsent"]'), null, 'Feedback has no SMS opt-in controls');
  const feedbackCard = document.querySelector('[data-form-card]');
  const disclosures = document.querySelector('[data-form-disclosures]');
  assert.ok(feedbackCard);
  assert.ok(disclosures);
  assert.equal(feedbackCard.contains(disclosures), false, 'Disclosure copy sits outside the visual card');
  assert.ok(feedbackCard.compareDocumentPosition(disclosures) & Node.DOCUMENT_POSITION_FOLLOWING);
  assert.equal(disclosures.querySelector('a[href="/sms-terms-and-conditions"]'), null);
  assert.ok(disclosures.querySelector('a[href="/privacy-policy"]'));
  assert.ok(document.querySelector('main > div').classList.contains('md:w-2/3'));
  await fill(identity);
  await submit();
  assert.equal(submissions.length, 0);
  assert.match(document.body.textContent, /Enter your feedback message/);
  await input('message', 'Synthetic feedback');
  document.querySelector('[name="cfToken"]').value = '';
  await submit();
  assert.equal(submissions.length, 0);
  assert.match(document.body.textContent, /Reload the page or call/);
  checks++;

  for (const [rating, expected] of [['1', 1], ['2', 2], ['3', 3], ['invalid', 3]]) {
    query.set('rating', rating);
    await reset(Feedback);
    await fill({ ...identity, message: 'Synthetic feedback' });
    nextResult = { ok: false, error: 'Synthetic unavailable service', fieldErrors: { 'contact.email': ['Synthetic email rejection'] } };
    await submit();
    assert.equal(redirects.length, 0);
    assert.match(document.body.textContent, /Synthetic email rejection/);
    assert.equal(document.querySelector('[type="submit"]').disabled, false);
    await input('email', 'retry@example.test');
    nextResult = { ok: true };
    await submit();
    const feedback = submissions.at(-1);
    sharedPayload(feedback.payload);
    assert.equal(feedback.payload.formType, 'feedback');
    assert.equal(feedback.payload.source.page, '/tell-us-why');
    assert.equal(feedback.payload.details.rating, expected);
    assert.equal(feedback.payload.details.message, 'Synthetic feedback');
    assert.equal(feedback.payload.smsConsent.projectSms, 'no', 'Feedback does not collect SMS permission');
    assert.equal(feedback.payload.smsConsent.marketingSms, 'no');
    assert.deepEqual(feedback.options, { gtmEvent: { event: 'feedback_submitted', rating: expected, page: '/tell-us-why' }, metaPixelEvents: 'Contact', contactReadyCookie: false });
    assert.deepEqual(redirects, [feedback.payload], 'Success immediately delegates the existing thank-you redirect');
    assert.deepEqual(routerVisits, [], 'No separate homepage redirect');
    checks++;
  }
  console.log(`${checks} referral/feedback contracts passed: validation, verification, error/retry, optional address, separate people, consent, rating, attribution, events and immediate redirects. No network requests.`);
} finally { await close(); }
