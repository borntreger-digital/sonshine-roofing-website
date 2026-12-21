import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const message = 'This form is not working right now. Reload the page or call (941) 866-4320.';
const providerUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const receiverUrl = 'https://receiver.example.test/lead';
const payload = {
  version: 'v2', formType: 'contact-lead', sri_lead_id: 'sri_synthetic-verification',
  submittedAt: '2026-12-04T00:00:00Z', source: { page: '/fixture' },
  contact: { firstName: 'Synthetic', lastName: 'Fixture', email: 'fixture@example.com', phone: '2025550100' },
  smsConsent: { projectSms: 'no', marketingSms: 'no' },
  details: { projectType: 'repair' }, antiSpam: { cfToken: 'synthetic-token' },
};

function scenario(mode, responseData = { success: true }, { missingSecret = false } = {}) {
  const env = {
    NODE_ENV: 'production', ALLOWED_ORIGIN: 'https://example.test',
    TURNSTILE_SECRET_KEY: missingSecret ? '' : 'synthetic-provider-secret',
    N8N_WEBHOOK_URL: receiverUrl, N8N_WEBHOOK_SECRET: 'synthetic-receiver-secret',
  };
  const timers = new Map();
  let timerId = 0, providerCalls = 0, forwards = 0;
  const signals = [], diagnostics = [], bodies = [], forwarded = [];
  const mockFetch = async (url, options) => {
    if (url === receiverUrl) {
      forwards++;
      forwarded.push(JSON.parse(options.body));
      return mode === 'delivery-failure'
        ? Response.json({ ok: false, error: 'Synthetic delivery failure' }, { status: 502 })
        : Response.json({ ok: true });
    }
    assert.equal(url, providerUrl, 'Only the isolated verification and delivery seams may run');
    providerCalls++;
    assert.equal(options.method, 'POST');
    assert.equal(options.cache, 'no-store');
    assert.ok(options.signal instanceof AbortSignal);
    signals.push(options.signal);
    if (mode === 'reject') throw new Error('Synthetic private provider transport detail');
    if (mode === 'non-ok') return new Response('Synthetic private provider response', { status: 503 });
    if (mode === 'invalid-json') return new Response('{not-json', { status: 200 });
    if (mode === 'fetch-timeout') {
      return new Promise((_resolve, reject) => options.signal.addEventListener('abort',
        () => reject(new DOMException('Synthetic timeout', 'AbortError')), { once: true }));
    }
    if (mode === 'body-timeout') {
      const stream = new ReadableStream({ start(controller) {
        options.signal.addEventListener('abort', () => controller.error(new DOMException('Synthetic body timeout', 'AbortError')), { once: true });
      } });
      bodies.push(stream);
      return new Response(stream, { status: 200 });
    }
    return Response.json(responseData);
  };
  const cache = new Map();
  function load(filename) {
    filename = resolve(root, filename);
    if (cache.has(filename)) return cache.get(filename).exports;
    const fixtureModule = { exports: {} }; cache.set(filename, fixtureModule);
    const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
      fileName: filename,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const require = (id) => {
      if (id === '@/lib/content/directus-special-offers') return { getSpecialOfferBySlug: async slug => {
        const projectType = ['retail', 'repair', 'inspection'].find(type => slug === `fixture-${type}`);
        return projectType ? { slug, projectType } : null;
      } };
      if (id === 'next/server') return { NextRequest: Request, NextResponse: Response };
      if (id === '@/lib/seo/site') return { isProdEnv: () => true, requireEnv: (key) => env[key], SITE_ORIGIN: 'https://example.test' };
      assert.ok(id.startsWith('@/') || id.startsWith('.'), `Unexpected isolated route import: ${id}`);
      const base = id.startsWith('@/') ? resolve(root, id.slice(2)) : resolve(dirname(filename), id);
      const target = [base, `${base}.ts`].find(existsSync);
      assert.ok(target, `Missing fixture module: ${id}`);
      return load(target);
    };
    new Function('require', 'module', 'exports', 'process', 'fetch', 'setTimeout', 'clearTimeout', 'console', source)(
      require, fixtureModule, fixtureModule.exports, { env }, mockFetch,
      (fn, ms) => { const id = ++timerId; timers.set(id, { fn, ms }); return id; },
      (id) => timers.delete(id), { error: (...args) => diagnostics.push(args) },
    );
    return fixtureModule.exports;
  }
  const { POST } = load('app/api/lead/route.ts');
  return {
    send: (body = payload, origin = 'https://example.test') => POST(new Request('https://example.test/api/lead', {
      method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(body),
    })),
    timers, signals, diagnostics, bodies, forwarded,
    get providerCalls() { return providerCalls; },
    get forwards() { return forwards; },
  };
}

let checks = 0;
const pass = (label) => { checks++; console.log(`PASS ${label}`); };
async function assertRejected(fixture, status, response) {
  assert.equal(response.status, status);
  assert.deepEqual(await response.json(), { ok: false, code: 'verification_failed', error: message });
  assert.equal(fixture.forwards, 0, 'Unverified leads never reach the delivery seam');
  assert.equal(fixture.timers.size, 0, 'Every verification exit clears its deadline');
  assert.equal(fixture.diagnostics.length, 0, 'Verification failures do not log provider data or tokens');
}

for (const mode of ['reject', 'non-ok', 'invalid-json']) {
  const fixture = scenario(mode);
  await assertRejected(fixture, 503, await fixture.send());
  assert.equal(fixture.providerCalls, 1);
  pass(`Provider ${mode} returns the public recovery response without delivery`);
}
for (const value of [null, true, [], {}, { success: 'true' }, { success: true, 'error-codes': 'invalid' }, { success: true, 'error-codes': [5] }, { success: true, 'error-codes': ['unexpected'] }]) {
  const fixture = scenario('shape', value);
  await assertRejected(fixture, 503, await fixture.send());
}
pass('Malformed provider shapes and contradictory success values fail closed');

// The success property itself must be boolean, even in an otherwise valid object.
{
  const fixture = scenario('shape', { success: null });
  await assertRejected(fixture, 503, await fixture.send());
  pass('A non-boolean success value cannot authorize a lead');
}
for (const mode of ['fetch-timeout', 'body-timeout']) {
  const fixture = scenario(mode);
  const pending = fixture.send();
  for (let attempt = 0; attempt < 10 && !fixture.providerCalls; attempt++) await new Promise(setImmediate);
  assert.equal(fixture.providerCalls, 1);
  if (mode === 'body-timeout') {
    assert.equal(fixture.bodies[0].locked, true, 'The deadline remains active after response body consumption begins');
  }
  assert.equal(fixture.timers.size, 1);
  const timer = [...fixture.timers.values()][0];
  assert.equal(timer.ms, 7000, 'Verification uses the existing bounded transport deadline');
  timer.fn();
  await assertRejected(fixture, 503, await pending);
  assert.equal(fixture.signals[0].aborted, true);
  pass(`A stalled ${mode === 'fetch-timeout' ? 'request' : 'response body'} is aborted and cannot forward a lead`);
}
{
  const fixture = scenario('pass', undefined, { missingSecret: true });
  await assertRejected(fixture, 503, await fixture.send());
  assert.equal(fixture.providerCalls, 0);
  pass('Missing provider configuration fails closed before any provider or delivery request');
}
{
  const fixture = scenario('rejected-token', { success: false, 'error-codes': ['timeout-or-duplicate'] });
  await assertRejected(fixture, 400, await fixture.send());
  pass('A real verification rejection stays a 400 with the same public recovery copy');
}
{
  const fixture = scenario('pass', { success: true, 'error-codes': [] });
  const response = await fixture.send();
  assert.equal(response.status, 200); assert.equal(fixture.forwards, 1);
  assert.equal(fixture.timers.size, 0);
  pass('Only a valid boolean success response permits one delivery');
}
{
  const fixture = scenario('delivery-failure');
  const response = await fixture.send();
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { ok: false, error: 'Synthetic delivery failure' });
  assert.equal(fixture.forwards, 1); assert.equal(fixture.timers.size, 0);
  pass('Unrelated delivery failures retain their own status and error contract');
}
{
  const fixture = scenario('pass');
  assert.equal((await fixture.send(payload, 'https://untrusted.example')).status, 403);
  assert.equal((await fixture.send({ ...payload, antiSpam: { cfToken: '' } })).status, 400);
  assert.equal((await fixture.send({ ...payload, antiSpam: { cfToken: '', hp_field: 'synthetic-bot' } })).status, 200);
  assert.equal(fixture.providerCalls, 0); assert.equal(fixture.forwards, 0);
  pass('Origin, required-token and honeypot guards still run before verification/delivery');
}
for (const projectType of ['repair', 'retail', 'inspection', 'something-else', 'maintenance']) {
  const fixture = scenario('pass');
  const response = await fixture.send({ ...payload, details: { projectType, notes: 'Synthetic note', roofAge: '20-plus-years', roofType: 'tile', amount: 50000, quizSummary: 'Retired', scores: {}, helpTopics: ['Retired'], helpTopicLabels: ['Retired'], helpSummary: 'Retired', preferredContact: 'email', bestTime: 'morning', bestTimeLabel: 'Morning' } });
  assert.equal(response.status, 200);
  assert.equal(fixture.forwarded[0].details.projectType, projectType === 'maintenance' ? 'inspection' : projectType);
  assert.equal(fixture.forwarded[0].details.notes, 'Synthetic note');
  for (const key of ['roofAge', 'roofAgeLabel', 'roofType', 'roofTypeLabel', 'amount', 'quizSummary', 'scores', 'helpTopics', 'helpTopicLabels', 'helpSummary', 'preferredContact', 'bestTime', 'bestTimeLabel']) {
    assert.equal(key in fixture.forwarded[0].details, false);
  }
}
pass('Four project choices and old maintenance input forward canonical values without retired fields');
for (const projectType of [undefined, '', 'Not provided', 'unknown', 'toString']) {
  const fixture = scenario('pass');
  const response = await fixture.send({ ...payload, details: { projectType } });
  assert.equal(response.status, 400);
  assert.ok((await response.json()).fieldErrors['details.projectType']);
  assert.equal(fixture.providerCalls, 0); assert.equal(fixture.forwards, 0);
}
pass('Missing or unsupported contact project types fail before provider and delivery calls');
{
  const fixture = scenario('pass');
  assert.equal((await fixture.send({ ...payload, formType: 'financing-calculator' })).status, 400);
  assert.equal(fixture.providerCalls, 0); assert.equal(fixture.forwards, 0);
  pass('Retired calculator submissions cannot enter active lead delivery');
}
{
  const fixture = scenario('pass');
  assert.equal((await fixture.send({ ...payload, formType: 'referral', details: {
    projectType: 'retail', referredHomeowner: { phone: '2025550199' },
  } })).status, 200);
  assert.equal(fixture.forwarded[0].details.projectType, 'retail');
  assert.equal(fixture.forwarded[0].details.referredHomeowner.phone, '12025550199');
  assert.equal(fixture.forwarded[0].details.referredHomeowner.address2, null);
  assert.equal(fixture.forwarded[0].details.notes, 'Not provided');
}
pass('Replacement referrals preserve the canonical category and normalize homeowner phone and optional values');
for (const projectType of ['retail', 'repair', 'inspection']) {
  const fixture = scenario('pass');
  assert.equal((await fixture.send({ ...payload, formType: 'special-offer', details: {
    offerSlug: `fixture-${projectType}`, projectType,
  } })).status, 200);
  assert.equal(fixture.forwarded[0].details.projectType, projectType);
  assert.deepEqual(Object.keys(fixture.forwarded[0].details).sort(), ['offerSlug', 'projectType']);
  assert.equal(fixture.forwarded[0].address, undefined);
}
pass('Each deployed offer category forwards without invented notes or address');
for (const details of [
  { offerSlug: 'unknown', projectType: 'repair' },
  { offerSlug: 'fixture-retail', projectType: 'repair' },
  { offerSlug: 'fixture-repair' },
  { offerSlug: 'fixture-repair', projectType: 'something-else' },
  { projectType: 'repair' },
]) {
  const fixture = scenario('pass');
  assert.equal((await fixture.send({ ...payload, formType: 'special-offer', details })).status, 400);
  assert.equal(fixture.providerCalls, 0); assert.equal(fixture.forwards, 0);
}
pass('Unknown offers and category mismatches fail before verification or delivery');
{
  const fixture = scenario('pass');
  assert.equal((await fixture.send(payload)).status, 200);
  assert.deepEqual(fixture.forwarded[0].address, { address2: null });
}
pass('Contact leads still send an explicit null line 2 when the entire address is missing');
for (const [value, expected] of [
  [undefined, null], [null, null], ['', null], ['   ', null],
  ['Not provided', null], [' Not provided ', null], [' Suite 2 ', 'Suite 2'],
]) {
  const contact = scenario('pass');
  assert.equal((await contact.send({
    ...payload, address: { address1: '1 Example Street', address2: value },
    details: { projectType: 'repair', notes: value },
  })).status, 200);
  assert.deepEqual(contact.forwarded[0].address, { address1: '1 Example Street', address2: expected });
  assert.equal(contact.forwarded[0].details.notes, value?.trim() || 'Not provided');

  const referral = scenario('pass');
  assert.equal((await referral.send({
    ...payload, formType: 'referral', details: {
      projectType: 'retail', referredHomeowner: { phone: '2025550199', address2: value }, notes: value,
    },
  })).status, 200);
  assert.equal(referral.forwarded[0].address, undefined);
  assert.equal(referral.forwarded[0].details.referredHomeowner.address2, expected);
  assert.equal(referral.forwarded[0].details.notes, value?.trim() || 'Not provided');
}
pass('Contact and referral line 2 preserve units and convert blanks and the legacy placeholder to null independently of notes');
for (const hp_field of ['', 'bot']) {
  const fixture = scenario('pass');
  const response = await fixture.send({ ...payload, formType: 'feedback',
    antiSpam: { ...payload.antiSpam, hp_field }, details: { message: 'Synthetic feedback', rating: 3 } });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.match(body.error, /call our office at \(941\) 866-4320/i);
  assert.equal(fixture.providerCalls, 0);
  assert.equal(fixture.forwards, 0);
}
pass('Stale feedback rejects before honeypot, verification and delivery');
console.log(`Verified ${checks} provider and API contracts with synthetic data and no network requests.`);
