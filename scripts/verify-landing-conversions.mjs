import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { JSDOM } from 'jsdom';

// Exercise the real browser storage/event contract without sending a lead or tag.
process.env.NODE_ENV = 'production';
const require = createRequire(import.meta.url);
const root = resolve(new URL('../', import.meta.url).pathname);
const dom = new JSDOM('', { url: 'https://example.test/landing/financing' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
const cache = new Map();
function load(filename) {
  filename = resolve(root, filename);
  if (cache.has(filename)) return cache.get(filename).exports;
  const mod = { exports: {} };
  cache.set(filename, mod);
  const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  function localRequire(id) {
    if (id.startsWith('@/') || id.startsWith('.')) {
      const base = id.startsWith('@/') ? resolve(root, id.slice(2)) : resolve(dirname(filename), id);
      const path = [base, `${base}.ts`, `${base}.tsx`].find(existsSync);
      assert.ok(path, `Missing module ${id}`);
      return load(path);
    }
    return require(id);
  }
  new Function('require', 'module', 'exports', code)(localRequire, mod, mod.exports);
  return mod.exports;
}
const thankYou = load('lib/lead-capture/thank-you.ts');
const attribution = load('lib/lead-capture/attribution.ts');
const { LEAD_CONVERSION_VALUES: values } = load('lib/lead-capture/conversion-values.ts');
assert.deepEqual(Object.keys(values).sort(), ['inspection', 'repair', 'retail', 'something-else']);
for (const value of Object.values(values)) {
  assert.ok(Number.isFinite(value) && value >= 0, 'Config values must be finite nonnegative numbers');
  assert.equal(Number(value.toFixed(2)), value, 'USD config values must have at most two decimal places');
}
const routes = ['/contact-us', '/', '/roof-replacement-sarasota-fl', '/roof-repair', '/roof-inspection', '/landing/roof-replacement', '/landing/roof-repair', '/landing/financing'];
let index = 0;
for (const page of routes) for (const projectType of Object.keys(values)) {
  window.history.replaceState({}, '', `${page}?gclid=synthetic-click&utm_source=google&utm_medium=cpc&utm_campaign=synthetic`);
  attribution.captureLeadAttributionFromCurrentUrl();
  const stored = attribution.getLeadAttributionForSubmit();
  assert.equal(stored.gclid, 'synthetic-click');
  assert.equal(stored.utm_campaign, 'synthetic');
  const payload = {
    sri_lead_id: `sri_landing_synthetic_${index++}`, formType: 'contact-lead',
    submittedAt: new Date().toISOString(), source: { ...stored, page },
    address: { city: 'Sarasota', zip: '34240' },
    // Old qualification data must neither affect values nor survive new context storage.
    details: { projectType, roofAge: '20-plus-years', roofType: 'metal' },
  };
  thankYou.persistThankYouContext(payload);
  const context = thankYou.readThankYouContext(payload.sri_lead_id);
  assert.deepEqual(context.details, { projectType });
  assert.equal(context.source.gclid, 'synthetic-click');
  const event = thankYou.fireAdsLeadSubmitOnce(context);
  assert.equal(event.conversion_value, values[projectType]);
  assert.equal(event.project_type, projectType);
  assert.equal(event.form_location, page);
  assert.equal(event.currency, 'USD');
  assert.equal(event.lead_id, payload.sri_lead_id);
  assert.equal(event.city, 'Sarasota'); assert.equal(event.zip, '34240');
  assert.equal('roof_age_bucket' in event, false); assert.equal('current_roof_type' in event, false);
  assert.equal(thankYou.fireAdsLeadSubmitOnce(context), null, 'Refresh must not duplicate a lead');
}
assert.equal(window.__gtmQueue.length, index, 'Delayed GTM receives each eligible event only once');
assert.equal(thankYou.readThankYouContext('sri_missing_context'), null);
const baseContext = {
  sri_lead_id: 'sri_legacy_synthetic', formType: 'contact-lead',
  submittedAt: new Date().toISOString(), source: { page: '/unrelated-page' },
};
for (const formType of ['financing-calculator', 'feedback']) {
  assert.equal(thankYou.buildAdsLeadDataLayerEvent({ ...baseContext, formType, details: { projectType: 'retail' } }), null);
}
for (const projectType of [undefined, '', 'Not provided', 'unknown', 'toString']) {
  assert.equal(thankYou.buildAdsLeadDataLayerEvent({ ...baseContext, details: { projectType } }), null);
}
thankYou.persistThankYouContext({ ...baseContext, formType: 'feedback', details: { projectType: 'repair' } });
assert.equal(thankYou.readThankYouContext(baseContext.sri_lead_id), null, 'Stale feedback cannot become a confirmation');
assert.equal(window.__gtmQueue.length, index);
const legacyInspection = thankYou.buildAdsLeadDataLayerEvent({ ...baseContext, details: { projectType: 'maintenance', roofAge: '20-plus-years', roofType: 'tile' } });
assert.equal(legacyInspection.project_type, 'inspection');
assert.equal(legacyInspection.conversion_value, values.inspection);
for (const details of [{ projectType: 'retail' }]) {
  const referral = thankYou.buildAdsLeadDataLayerEvent({ ...baseContext, formType: 'referral', details });
  assert.equal(referral.project_type, 'retail'); assert.equal(referral.conversion_value, values.retail);
}
// An unrecognized stored value is not silently upgraded into a referral conversion.
thankYou.persistThankYouContext({ ...baseContext, formType: 'referral', details: { projectType: 'unknown' } });
assert.equal(thankYou.buildAdsLeadDataLayerEvent(thankYou.readThankYouContext(baseContext.sri_lead_id)), null);
// The existing converted-ID store suppresses already-converted legacy contexts after the value change.
const convertedId = 'sri_landing_synthetic_0';
assert.equal(thankYou.fireAdsLeadSubmitOnce({ ...baseContext, sri_lead_id: convertedId, details: { projectType: 'maintenance' } }), null);
// Storage access failure falls back to the existing cookie contract.
Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('storage blocked'); } });
const cookieContext = { ...baseContext, sri_lead_id: 'sri_cookie_only', details: { projectType: 'something-else' } };
thankYou.persistThankYouContext(cookieContext);
assert.equal(thankYou.fireAdsLeadSubmitOnce(thankYou.readThankYouContext(cookieContext.sri_lead_id)).conversion_value, values['something-else']);
assert.equal(thankYou.fireAdsLeadSubmitOnce(cookieContext), null);
console.log(`Verified ${index} config-driven value/page cases, canonical/legacy contexts, exclusion, attribution, queue and dedupe. No network requests.`);

// Release browser expiry timers after the delayed-GTM assertions.
dom.window.close();
