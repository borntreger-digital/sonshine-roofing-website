import assert from 'node:assert/strict';
import { createReactFixture } from './lib/react-fixture.mjs';

const mocks = {};
const fixture = createReactFixture(mocks);
const { load, React, mount, close } = fixture;
const ec = load('lib/lead-capture/enhanced-conversions.ts');
const thankYou = load('lib/lead-capture/thank-you.ts');
const gtm = load('lib/telemetry/gtm.ts');
const actualNow = Date.now;
const actualSetTimeout = window.setTimeout;
const actualClearTimeout = window.clearTimeout;
const actualInfo = console.info;
const logs = [];
console.info = (...args) => logs.push(args);
let now = actualNow(), nextTimer = 0;
const timers = new Map();
Date.now = () => now;
window.setTimeout = (callback, delay) => {
  const id = ++nextTimer;
  timers.set(id, { callback, at: now + delay });
  return id;
};
window.clearTimeout = id => timers.delete(id);
function advance(ms) {
  now += ms;
  for (const [id, timer] of [...timers]) if (timer.at <= now) {
    timers.delete(id);
    timer.callback();
  }
}
let id = 0;
const payload = (overrides = {}) => ({
  version: 'v2', sri_lead_id: `sri_ec_fixture_${++id}`, formType: 'contact-lead',
  submittedAt: new Date(now).toISOString(), source: { page: '/contact-us' },
  contact: { firstName: '  Alex ', lastName: ' Example ', email: ' A.Lex+Test@GMAIL.COM ', phone: '(202) 555-0123' },
  address: { address1: ' 123 Example St ', city: ' Sarasota ', state: ' FL ', zip: ' 01234 ', address2: 'private-unit' },
  details: { projectType: 'retail', notes: 'private-note' },
  smsConsent: { projectSms: 'no', marketingSms: 'no', disclosureVersion: 'sms-consent-v1' },
  antiSpam: { cfToken: 'private-verification' },
  ...overrides,
});
const fullData = {
  email: 'alex+test@gmail.com', phone_number: '+12025550123',
  address: { first_name: 'Alex', last_name: 'Example', street: '123 Example St', city: 'Sarasota', region: 'FL', postal_code: '01234', country: 'US' },
};
const contactData = { email: fullData.email, phone_number: fullData.phone_number, address: { first_name: 'Alex', last_name: 'Example' } };
function accept(input) {
  thankYou.persistThankYouContext(input);
  const context = thankYou.readThankYouContext(input.sri_lead_id);
  assert.ok(context);
  return { context, event: thankYou.fireAdsLeadSubmitOnce(context) };
}
// Simulate GTM v2 recursive model merging, evaluating variables at each event.
// This deliberately retains fields unless reset, detecting cross-lead leakage.
function attachModel() {
  const model = {}, seen = [];
  const merge = (target, source) => {
    for (const [key, value] of Object.entries(source)) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        if (!target[key] || typeof target[key] !== 'object') target[key] = {};
        merge(target[key], value);
      } else target[key] = value;
    }
  };
  window.dataLayer = [];
  window.dataLayer.push = (...messages) => {
    for (const message of messages) {
      merge(model, message);
      if (message.event) seen.push(structuredClone(model));
    }
    return Array.prototype.push.apply(window.dataLayer, messages);
  };
  return { model, seen };
}
try {
  const original = payload(), untouched = structuredClone(original);
  assert.deepEqual(ec.buildEnhancedConversionData(original), fullData);
  assert.deepEqual(original, untouched, 'Matching cleanup must not change the operational lead payload');
  for (const [input, expected] of [
    ['2025550123', '+12025550123'], ['12025550123', '+12025550123'], ['+1 202 555 0123', '+12025550123'],
    ['+442079460123', undefined], ['2025550123123', undefined], ['2025550123 ext 4', undefined], ['+2025550123', undefined], ['123', undefined], ['0000000000', undefined], ['1234567890', undefined],
  ]) assert.equal(ec.buildEnhancedConversionData(payload({ contact: { phone: input } })).phone_number, expected);
  for (const [input, expected] of [
    [' A.Lex@Googlemail.Com ', 'alex@googlemail.com'], [' A.Lex+tag@Example.Test ', 'a.lex+tag@example.test'],
    ['notprovided@example.com', undefined], ['bad address', undefined],
  ]) assert.equal(ec.buildEnhancedConversionData(payload({ contact: { email: input } })).email, expected);
  const short = payload({ address: Object.fromEntries(['address1','city','state','zip'].map(key => [key, 'Not provided'])) });
  assert.deepEqual(ec.buildEnhancedConversionData(short), contactData);
  const referral = payload({ formType: 'referral', details: { projectType: 'retail', referredHomeowner: { firstName: 'Other', email: 'other@example.test', address1: '999 Other St' } } });
  assert.deepEqual(ec.buildEnhancedConversionData(referral), contactData, 'Never mix in the homeowner or a referral property');
  assert.deepEqual(ec.buildEnhancedConversionData(payload({ formType: 'special-offer' })), contactData);
  assert.equal(ec.buildEnhancedConversionData(payload({ formType: 'feedback' })), undefined);

  window.__gtmLoaded = true;
  const { model, seen } = attachModel();
  for (const projectType of ['retail', 'repair', 'inspection', 'something-else']) {
    const { context, event } = accept(payload({ details: { projectType } }));
    assert.equal(event.project_type, projectType);
    assert.equal(event.ads_user_data, undefined, 'Return/debug event must remain free of enhanced data');
    assert.deepEqual(seen.at(-1).ads_user_data, fullData);
    assert.equal(model.ads_user_data, null);
    assert.equal(thankYou.fireAdsLeadSubmitOnce(context), null);
  }
  accept(short);
  assert.deepEqual(seen.at(-1).ads_user_data, contactData, 'Contact-only lead must not inherit earlier street or ZIP');
  accept(referral);
  assert.deepEqual(seen.at(-1).ads_user_data, contactData);
  const offer = payload({ formType: 'special-offer', details: { projectType: 'repair', offerSlug: 'fixture', offerCode: 'SYNTHETIC' } });
  accept(offer);
  assert.equal(seen.at(-1).offer_slug, 'fixture');
  assert.equal(seen.at(-1).offer_code, 'SYNTHETIC');
  assert.deepEqual(seen.at(-1).ads_user_data, contactData);
  const baseCount = seen.length;
  const retired = payload({ formType: 'feedback' });
  thankYou.persistThankYouContext(retired);
  assert.equal(thankYou.readThankYouContext(retired.sri_lead_id), null);
  assert.equal(thankYou.fireAdsLeadSubmitOnce(thankYou.buildThankYouContext(retired)), null);
  assert.equal(seen.length, baseCount);
  assert.equal(thankYou.readThankYouContext('missing'), null);
  assert.equal(window.sessionStorage.getItem(ec.ENHANCED_DATA_KEY), null, 'All consumed data removed');
  assert.doesNotMatch(window.localStorage.getItem(thankYou.THANK_YOU_CONTEXT_KEY), /alex|Example St|first_name|phone_number/i);
  assert.doesNotMatch(decodeURIComponent(document.cookie), /alex|Example St|first_name|phone_number/i);
  assert.doesNotMatch(thankYou.buildThankYouUrl(original), /alex|Example|202555|01234/i);
  assert.equal(timers.size, 0);

  // Queue delivery uses the same resets, with sensitive values kept off the public queue.
  window.__gtmLoaded = false;
  const queued = accept(payload());
  assert.equal(window.__gtmQueue.length, 1);
  assert.doesNotMatch(JSON.stringify(window.__gtmQueue), /alex|Example St|phone_number/i);
  gtm.flushQueuedEvents(window);
  assert.deepEqual(seen.at(-1).ads_user_data, fullData);
  assert.equal(window.__gtmQueue.length, 0);
  assert.equal(thankYou.fireAdsLeadSubmitOnce(queued.context), null);
  assert.equal(timers.size, 0);
  accept(payload());
  advance(ec.ENHANCED_DATA_MAX_AGE_MS + 1);
  gtm.flushQueuedEvents(window);
  assert.equal(seen.at(-1).ads_user_data, null, 'Expired enrichment must not suppress the base conversion');
  assert.equal(timers.size, 0);
  // Even if background-tab timers have not fired, dispatch checks the deadline.
  accept(payload());
  now += ec.ENHANCED_DATA_MAX_AGE_MS + 1;
  gtm.flushQueuedEvents(window);
  assert.equal(seen.at(-1).ads_user_data, null);
  assert.equal(timers.size, 0);

  const stale = payload();
  thankYou.persistThankYouContext(stale);
  assert.ok(window.sessionStorage.getItem(ec.ENHANCED_DATA_KEY));
  advance(ec.ENHANCED_DATA_MAX_AGE_MS + 1);
  assert.equal(window.sessionStorage.getItem(ec.ENHANCED_DATA_KEY), null, 'Active-page expiry removes stored contact data');
  window.__gtmLoaded = true;
  thankYou.fireAdsLeadSubmitOnce(thankYou.readThankYouContext(stale.sri_lead_id));
  assert.equal(seen.at(-1).ads_user_data, null);
  // Reload simulation: session data survives, then read rejects expired/malformed records.
  const reload = payload();
  thankYou.persistThankYouContext(reload);
  const saved = window.sessionStorage.getItem(ec.ENHANCED_DATA_KEY);
  timers.clear();
  window.sessionStorage.setItem(ec.ENHANCED_DATA_KEY, saved);
  now += ec.ENHANCED_DATA_MAX_AGE_MS + 1;
  thankYou.fireAdsLeadSubmitOnce(thankYou.readThankYouContext(reload.sri_lead_id));
  assert.equal(seen.at(-1).ads_user_data, null);
  for (const value of ['broken JSON', 'null', '[]', '{"bad":{"expiresAt":999999999999999}}']) {
    window.sessionStorage.setItem(ec.ENHANCED_DATA_KEY, value);
    assert.equal(ec.takeEnhancedConversionData('bad'), undefined);
    assert.equal(window.sessionStorage.getItem(ec.ENHANCED_DATA_KEY), null);
  }
  const denied = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
  Object.defineProperty(window, 'sessionStorage', { configurable: true, get() { throw new Error('blocked'); } });
  accept(payload());
  assert.equal(seen.at(-1).ads_user_data, null);
  Object.defineProperty(window, 'sessionStorage', denied);
  const storage = window.sessionStorage;
  const storagePrototype = Object.getPrototypeOf(storage);
  const setItem = storagePrototype.setItem, getItem = storagePrototype.getItem, removeItem = storagePrototype.removeItem;
  try {
    storagePrototype.setItem = function(...args) { if (this === storage) throw new Error('quota'); return setItem.apply(this, args); };
    accept(payload());
    assert.equal(seen.at(-1).ads_user_data, null);
    storagePrototype.setItem = setItem;
    const blockedRead = payload();
    thankYou.persistThankYouContext(blockedRead);
    storagePrototype.getItem = function(...args) { if (this === storage) throw new Error('read blocked'); return getItem.apply(this, args); };
    thankYou.fireAdsLeadSubmitOnce(thankYou.readThankYouContext(blockedRead.sri_lead_id));
    assert.equal(seen.at(-1).ads_user_data, null);
    storagePrototype.getItem = getItem;
    const blockedRemoval = payload();
    thankYou.persistThankYouContext(blockedRemoval);
    storagePrototype.removeItem = function(...args) { if (this === storage) throw new Error('remove blocked'); return removeItem.apply(this, args); };
    thankYou.fireAdsLeadSubmitOnce(thankYou.readThankYouContext(blockedRemoval.sri_lead_id));
    assert.equal(seen.at(-1).ads_user_data, null);
  } finally {
    storagePrototype.setItem = setItem; storagePrototype.getItem = getItem; storagePrototype.removeItem = removeItem;
    storage.clear();
  }
  // Missing-data/QuickQuote paths explicitly reset any stale data supplied by previous events.
  accept(payload());
  gtm.pushToDataLayer({ event: 'lead_form_submitted', form: 'quickquote_web_form' });
  assert.equal(seen.at(-1).ads_user_data, null);
  gtm.pushToDataLayer({ event: 'ads_lead_submit', lead_id: 'synthetic-quickquote', project_type: 'retail' });
  assert.equal(seen.at(-1).ads_user_data, null);
  assert.equal(model.ads_user_data, null);
  gtm.pushToDataLayer({ event: 'ordinary_event' }, { userData: fullData, expiresAt: now + 1000 });
  assert.equal(seen.at(-1).ads_user_data, null, 'Only Ads lead events may consume the handoff');
  assert.doesNotMatch(JSON.stringify(logs), /alex|Example St|phone_number|private-note|private-verification/i);

  // Actual thank-you component debug output remains based on the non-PII context.
  Date.now = actualNow;
  window.setTimeout = actualSetTimeout;
  window.clearTimeout = actualClearTimeout;
  const renderPayload = payload();
  thankYou.persistThankYouContext(renderPayload);
  mocks['next/navigation'] = { useSearchParams: () => new URLSearchParams({ sri_lead_id: renderPayload.sri_lead_id }) };
  mocks['@/components/utils/SmartLink'] = { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) };
  await mount(load('components/lead-capture/thank-you/ThankYouClient.tsx').default);
  assert.doesNotMatch(document.body.textContent, /alex|Example St|phone_number|first_name/i);
  assert.equal(window.sessionStorage.getItem(ec.ENHANCED_DATA_KEY), null);
  // Exercise the unchanged QuickQuote bridge with the actual shared delivery
  // module, a local vendor stub and a mocked public configuration response.
  globalThis.MutationObserver = window.MutationObserver;
  mocks['@/components/utils/SitePhoneLink'] = { __esModule: true, default: () => null };
  window.QuickQuote = { render() {
    document.getElementById('quickquote-web-form').innerHTML = '<div data-qq-fallback>Fixture</div>';
  } };
  globalThis.fetch = async url => {
    const parsed = new URL(url);
    assert.equal(parsed.pathname, '/api/contractor-config');
    return Response.json({ contractorID: parsed.searchParams.get('contractorId') });
  };
  accept(payload());
  const beforeQuickQuote = seen.filter(event => event.event === 'ads_lead_submit').length;
  await mount(load('components/lead-capture/quickquote/QuickQuoteWebForm.tsx').default);
  await fixture.act(async () => window.dataLayer.push({ event: 'qq_form_submit_success', lead_id: 'synthetic-real-bridge' }));
  assert.equal(seen.filter(event => event.event === 'ads_lead_submit').length, beforeQuickQuote + 1);
  assert.equal(seen.at(-1).lead_id, 'synthetic-real-bridge');
  assert.equal(seen.at(-1).ads_user_data, null);
  assert.equal(model.ads_user_data, null);
  await fixture.act(async () => window.dataLayer.push({ event: 'qq_form_submit_success', lead_id: 'synthetic-real-bridge' }));
  assert.equal(seen.filter(event => event.event === 'ads_lead_submit').length, beforeQuickQuote + 1, 'QuickQuote dedupe remains intact');
  console.log('Verified native EC formatting, all form families/categories, referral separation, storage/queue expiry and failure, dedupe, GTM model isolation, QuickQuote exclusion, debug/log privacy. No network requests.');
} finally {
  Date.now = actualNow;
  window.setTimeout = actualSetTimeout;
  window.clearTimeout = actualClearTimeout;
  console.info = actualInfo;
  await close();
}
