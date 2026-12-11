import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const root = resolve(new URL('../', import.meta.url).pathname);
const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/roof-repair', pretendToBeVisual: true });
for (const key of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'Node']) globalThis[key] = dom.window[key];
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
HTMLElement.prototype.scrollIntoView = () => {};
let width = 360;
HTMLElement.prototype.getBoundingClientRect = function () {
  const height = this.querySelector('iframe, [role="status"], [role="alert"]') ? 65 : 0;
  return { width, height, top: 0, bottom: height, left: 0, right: width };
};
const observers = new Set();
globalThis.ResizeObserver = class {
  constructor(callback) { this.callback = callback; }
  observe() { observers.add(this); }
  disconnect() { observers.delete(this); }
};
const React = require('react');
const { act } = React;
const { createRoot, hydrateRoot } = require('react-dom/client');
const { renderToString } = require('react-dom/server');
const realTimeout = globalThis.setTimeout, realClear = globalThis.clearTimeout, realNow = Date.now;
const timers = new Map();
let time = 1_000_000, timerId = 0;
Date.now = () => time;
globalThis.setTimeout = (fn, ms, ...args) => {
  if (ms < 10_000) return realTimeout(fn, ms, ...args);
  const id = ++timerId; timers.set(id, { at: time + ms, fn: () => fn(...args) }); return id;
};
globalThis.clearTimeout = id => { if (!timers.delete(id)) realClear(id); };
const tick = async ms => {
  await act(async () => {
    time += ms;
    for (const [id, timer] of [...timers]) if (timer.at <= time) { timers.delete(id); timer.fn(); }
  });
};
process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'synthetic-public-widget';
let mounted, cache, instances, requests, redirects, events, responseMode, heldResponse;
const host = tag => ({ children, ...props }) => {
  for (const key of ['variant', 'size', 'data-icon-affordance', 'proseGuard']) delete props[key];
  return React.createElement(tag, props, children);
};
const api = {
  render(container, options) {
    const id = instances.length;
    const iframe = document.createElement('iframe');
    iframe.title = 'Synthetic verification'; container.appendChild(iframe);
    instances.push({ id, options, iframe, removed: false });
    return id;
  },
  remove(id) { instances[id].removed = true; instances[id].iframe.remove(); },
};
function load(filename) {
  filename = resolve(root, filename);
  if (cache.has(filename)) return cache.get(filename).exports;
  const loaded = { exports: {} }; cache.set(filename, loaded);
  const localRequire = id => {
    if (id === 'next/dynamic') return { __esModule: true, default: fn => fn.toString().includes('Turnstile') ? load('components/lead-capture/Turnstile.tsx').default : () => null };
    if (id === 'next/navigation') return { usePathname: () => '/roof-repair' };
    if (id === '@/components/lead-capture/useUtmParams') return { useUtmParams: () => ({ source: 'fixture' }) };
    if (id === '@/lib/content/site-settings-context') return { useSiteSettings: () => ({ phone: '(941) 555-0100', phoneHref: 'tel:+19415550100' }) };
    if (id === '@/lib/telemetry/gtm') return { pushToDataLayer: event => events.push(event) };
    if (id === '@/lib/telemetry/meta') return { trackMetaPixel: () => {} };
    if (id === '@/lib/lead-capture/thank-you') return { redirectToThankYou: payload => redirects.push(payload) };
    if (id === '@/components/media/StaticMediaProvider') return { __esModule: true, default: () => null };
    if (id === '@/components/ui/button') return { Button: host('button') };
    if (id === '@/components/utils/SmartLink') return { __esModule: true, default: host('a') };
    if (id.endsWith('.module.css')) return { __esModule: true, default: { root: 'verification-root', slot: 'verification-slot', status: 'verification-status' } };
    if (id.startsWith('@/') || id.startsWith('.')) {
      const base = id.startsWith('@/') ? resolve(root, id.slice(2)) : resolve(dirname(filename), id);
      const target = [base, `${base}.ts`, `${base}.tsx`].find(existsSync);
      assert.ok(target, `Missing test module: ${id}`);
      return load(target);
    }
    return require(id);
  };
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  new Function('require', 'module', 'exports', source)(localRequire, loaded, loaded.exports);
  return loaded.exports;
}
async function setup({ ready = false, strict = false, wrapper = false, missingKey = false, prefocused = false } = {}) {
  if (mounted) await act(async () => mounted.unmount());
  timers.clear(); observers.clear(); cache = new Map(); instances = []; requests = []; redirects = []; events = [];
  responseMode = 'ok'; heldResponse = null; width = 360;
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = missingKey ? '' : 'synthetic-public-widget';
  document.head.innerHTML = ''; document.body.innerHTML = '<div id="root"></div>';
  if (ready) window.turnstile = api; else delete window.turnstile;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/lead', 'Only a synthetic local lead endpoint may be called');
    requests.push(JSON.parse(options.body));
    if (responseMode === 'hold') return new Promise(resolve => { heldResponse = resolve; });
    return Response.json({ ok: responseMode === 'ok', error: responseMode === 'ok' ? undefined : 'Synthetic rejection' }, { status: responseMode === 'ok' ? 200 : 503 });
  };
  const Component = load(wrapper ? 'components/lead-capture/Turnstile.tsx' : 'components/lead-capture/lead-form/EstimateRequestForm.tsx').default;
  const element = React.createElement(Component, wrapper ? { active: true } : {});
  const html = renderToString(element);
  if (!wrapper) {
    assert.doesNotMatch(html, /verification-slot|verification-status|Verification starts/);
    assert.match(html, /margin-top:0/, 'No idle verification spacing is server-rendered');
    assert.doesNotMatch(html, /<iframe|challenges.cloudflare.com/);
  }
  if (prefocused) {
    document.getElementById('root').innerHTML = html;
    autofill();
    form().elements.namedItem('email').focus();
    await act(async () => { mounted = hydrateRoot(document.getElementById('root'), element); });
  } else {
    mounted = createRoot(document.getElementById('root'));
    await act(async () => mounted.render(strict ? React.createElement(React.StrictMode, null, element) : element));
  }
  return Component;
}
const form = () => document.querySelector('form');
const script = () => document.querySelector('script[src*="challenges.cloudflare.com"]');
const current = () => instances.findLast(instance => !instance.removed);
const fire = async (target, type) => act(async () => target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true })));
const clickText = async text => {
  const button = [...document.querySelectorAll('button')].find(button => button.textContent === text);
  assert.ok(button, `Button exists: ${text}`); await fire(button, 'click');
};
const complete = async (token = 'synthetic-fresh-token', instance = current()) => act(async () => instance.options.callback(token));
const readyScript = async () => act(async () => { window.turnstile = api; script().dispatchEvent(new Event('load')); });
function autofill() {
  for (const [name, value] of Object.entries({ firstName: 'Synthetic', lastName: 'Fixture', email: 'fixture@example.com', phone: '9415550100' })) form().elements.namedItem(name).value = value;
  document.querySelector('[name="projectType"][value="repair"]').checked = true;
  document.querySelector('[name="smsProjectConsent"][value="no"]').checked = true;
  document.querySelector('[name="smsMarketingConsent"][value="no"]').checked = true;
}
let cases = 0;
const passed = message => { cases++; console.log(`PASS ${message}`); };
try {
  {
    await setup();
    assert.equal(script(), null); assert.equal(instances.length, 0);
    await fire(form(), 'pointerdown'); assert.ok(script());
    await fire(form().elements.namedItem('email'), 'focusin');
    assert.equal(document.querySelectorAll('script[src*="challenges.cloudflare.com"]').length, 1);
    await readyScript(); assert.equal(instances.length, 1);
  }
  passed('Estimate form defers until interaction and shares a single load');

  await setup(); await fire(form(), 'pointerdown');
  const verificationStatus = () => document.querySelector('[aria-label="Security verification"] :is([role="status"], [role="alert"])');
  assert.equal(verificationStatus(), null, 'Loading verification does not add a status paragraph');
  await readyScript();
  await act(async () => current().options['before-interactive-callback']());
  assert.equal(verificationStatus(), null, 'The provider challenge needs no duplicate status paragraph');
  await complete();
  assert.equal(verificationStatus(), null, 'Successful verification stays quiet');
  assert.equal(requests.length, 0);
  passed('Loading, interactive, and successful verification add no routine status text');

  await setup();
  await act(async () => document.querySelector('[name="smsProjectConsent"][value="no"]').click());
  assert.ok(script());
  await readyScript();
  assert.equal(instances.length, 1); assert.equal(requests.length, 0);
  passed('Click-only assistive interaction activates the controlled form without a lead');

  await setup({ prefocused: true });
  assert.ok(script(), 'A focused server-rendered field starts verification on hydration');
  assert.equal(form().elements.namedItem('email').value, 'fixture@example.com');
  await readyScript(); await complete('synthetic-after-hydration');
  assert.equal(requests.length, 0);
  await fire(form(), 'submit');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].contact.email, 'fixture@example.com');
  assert.equal(requests[0].details.projectType, 'repair');
  assert.equal(requests[0].smsConsent.projectSms, 'no');
  passed('Pre-hydration focus preserves autofill and consent without automatic submission');

  await setup(); autofill(); await fire(form(), 'submit');
  assert.equal(requests.length, 0); assert.match(document.body.textContent, /Verifying/);
  await fire(form(), 'submit'); await readyScript();
  await complete(); await complete();
  assert.equal(requests.length, 1); assert.equal(redirects.length, 1); assert.equal(events.length, 1);
  assert.equal(requests[0].contact.email, 'fixture@example.com');
  assert.equal(requests[0].smsConsent.projectSms, 'no');
  assert.equal(requests[0].antiSpam.cfToken, 'synthetic-fresh-token');
  assert.equal(requests[0].details.formVariant, 'heroEmbedded', 'Compact submission preserves its routing marker');
  passed('Autofill plus immediate Submit resumes exactly once with the callback token');

  await setup({ ready: true }); await fire(form().elements.namedItem('email'), 'focusin');
  await complete(); assert.equal(requests.length, 0);
  await fire(form(), 'submit'); assert.equal(requests.length, 0); assert.match(document.body.textContent, /highlighted fields/);
  passed('Focus and token success cannot submit; invalid fields retain validation');

  await setup({ ready: true }); autofill(); await fire(form(), 'submit');
  await act(async () => current().options['before-interactive-callback']());
  assert.equal(document.activeElement.getAttribute('aria-label'), 'Security verification');
  await clickText('Cancel waiting'); await complete(); assert.equal(requests.length, 0);
  await fire(form(), 'submit'); assert.equal(requests.length, 1);
  passed('Interactive challenge receives focus; cancellation blocks late auto-submit');

  await setup({ ready: true }); autofill(); await fire(form(), 'submit');
  await fire(form().elements.namedItem('email'), 'input'); await complete();
  assert.equal(requests.length, 0);
  passed('Editing a queued draft cancels it');

  await setup({ ready: true }); autofill(); await fire(form(), 'submit');
  await tick(10_000); assert.equal(verificationStatus(), null);
  assert.match(document.body.textContent, /Cancel waiting/);
  await tick(50_000); assert.match(document.body.textContent, /This form is not working right now\. Reload the page or call \(941\) 866-4320\./);
  assert.equal(verificationStatus().getAttribute('role'), 'alert', 'Failures retain an announced error role');
  assert.equal(requests.length, 0);
  await clickText('Retry verification'); await fire(form(), 'submit'); await complete('synthetic-after-timeout');
  assert.equal(requests.length, 1);
  passed('Waiting stays quiet, preserves cancellation, and recovers from timeout with explicit retry');

  await setup({ ready: true }); autofill(); await fire(form(), 'submit');
  await tick(60_000); assert.match(document.body.textContent, /This form is not working right now\. Reload the page or call \(941\) 866-4320\./);
  await complete('synthetic-late-success');
  assert.equal(requests.length, 0, 'A late token cannot restore the timed-out submission');
  assert.equal(redirects.length, 0); assert.equal(events.length, 0);
  assert.equal(verificationStatus(), null, 'Late success clears the failure without adding success copy');
  assert.doesNotMatch(document.body.textContent, /This form is not working right now|Retry verification/);
  await fire(form(), 'submit');
  assert.equal(requests.length, 1, 'A fresh explicit Submit may use the late token exactly once');
  assert.equal(requests[0].antiSpam.cfToken, 'synthetic-late-success');
  assert.equal(redirects.length, 1); assert.equal(events.length, 1);
  passed('Late token success clears timeout feedback without restoring canceled submission');

  await setup(); autofill(); await fire(form(), 'submit');
  await fire(script(), 'error'); assert.equal(script(), null); assert.match(document.body.textContent, /This form is not working right now\. Reload the page or call \(941\) 866-4320\./);
  await clickText('Retry verification'); assert.ok(script()); await readyScript(); await complete();
  assert.equal(requests.length, 0); await fire(form(), 'submit'); assert.equal(requests.length, 1);
  passed('Failed script load is retryable without silently resubmitting');

  await setup(); await fire(form(), 'pointerdown'); await tick(30_000);
  assert.equal(script(), null); assert.match(document.body.textContent, /This form is not working right now\. Reload the page or call \(941\) 866-4320\./);
  await clickText('Retry verification'); await readyScript();
  passed('Script-load timeout releases the shared loader for a new attempt');

  await setup({ ready: true }); autofill(); await fire(form(), 'pointerdown');
  await complete('synthetic-expiring');
  await act(async () => current().options['expired-callback']());
  assert.equal(verificationStatus(), null, 'Background token renewal stays quiet before Submit');
  await fire(form(), 'submit'); assert.equal(requests.length, 0);
  assert.match(verificationStatus().textContent, /Verification expired\. Retry verification to continue\./);
  await complete('synthetic-renewed'); assert.equal(requests[0].antiSpam.cfToken, 'synthetic-renewed');
  passed('Expired tokens wait for renewal instead of being sent');

  await setup({ ready: true }); autofill(); await fire(form(), 'pointerdown'); await complete('synthetic-aged');
  await tick(300_001); const aged = current(); await fire(form(), 'submit');
  assert.ok(aged.removed); assert.equal(requests.length, 0);
  await complete('synthetic-after-age'); assert.equal(requests.length, 1);
  passed('Local token age guards against a delayed expiry callback');

  await setup({ ready: true }); responseMode = 'fail'; autofill(); await fire(form(), 'submit');
  const original = current(); await complete('synthetic-consumed');
  assert.equal(requests.length, 1); assert.ok(original.removed); assert.equal(redirects.length, 0); assert.equal(events.length, 0);
  const id = requests[0].sri_lead_id;
  await act(async () => original.options.callback('synthetic-obsolete'));
  responseMode = 'ok'; await fire(form(), 'submit'); assert.equal(requests.length, 1);
  await complete('synthetic-retry'); assert.equal(requests.length, 2);
  assert.equal(requests[1].sri_lead_id, id); assert.equal(requests[1].antiSpam.cfToken, 'synthetic-retry');
  assert.equal(events.length, 1); assert.equal(redirects.length, 1);
  passed('API failure discards consumed tokens, ignores obsolete callbacks, and preserves retry identity');

  await setup({ ready: true }); responseMode = 'hold'; autofill(); await fire(form(), 'submit'); await complete();
  await fire(form(), 'submit'); assert.equal(requests.length, 1);
  await act(async () => heldResponse(Response.json({ ok: true })));
  passed('An in-flight request rejects repeated Submit events');

  await setup({ ready: true, strict: true }); autofill(); await fire(form(), 'submit');
  const abandoned = current(); await act(async () => mounted.unmount()); mounted = null;
  await act(async () => abandoned.options.callback('synthetic-late'));
  assert.ok(abandoned.removed); assert.equal(requests.length, 0);
  passed('Strict Mode and unmount cleanup cannot send an abandoned lead');

  await setup({ ready: true, wrapper: true, strict: true });
  assert.equal(instances.filter(instance => !instance.removed).length, 1);
  await complete(); assert.equal(document.querySelector('[name="cfToken"]').value, 'synthetic-fresh-token');
  await act(async () => current().options['after-interactive-callback']());
  assert.equal(document.querySelector('[name="cfToken"]').value, 'synthetic-fresh-token', 'Late interaction completion cannot clear a successful token');
  await act(async () => current().options['timeout-callback']());
  assert.equal(document.querySelector('[name="cfToken"]').value, '');
  assert.equal(current().options.retry, 'auto'); assert.equal(current().options['refresh-expired'], 'auto');
  passed('Explicitly activated wrappers retain hidden-token and expiry behavior');

  await setup({ ready: true }); await fire(form(), 'pointerdown');
  const wide = current();
  await act(async () => { width = 260; for (const observer of observers) observer.callback(); });
  assert.ok(wide.removed); assert.equal(current().options.size, 'compact');
  passed('Narrow form containers select the compact widget without retaining the previous token');

  await setup();
  const Turnstile = load('components/lead-capture/Turnstile.tsx').default;
  await act(async () => mounted.render(React.createElement(React.Fragment, null,
    React.createElement(Turnstile, { key: 'a', active: true, hiddenInputName: 'tokenA' }),
    React.createElement(Turnstile, { key: 'b', active: true, hiddenInputName: 'tokenB' }))));
  assert.equal(document.querySelectorAll('script[src*="challenges.cloudflare.com"]').length, 1);
  await readyScript(); assert.equal(instances.length, 2);
  await complete('synthetic-a', instances[0]); await complete('synthetic-b', instances[1]);
  assert.equal(document.querySelector('[name="tokenA"]').value, 'synthetic-a');
  assert.equal(document.querySelector('[name="tokenB"]').value, 'synthetic-b');
  passed('Concurrent forms share the script and retain independent widget tokens');
  await setup({ missingKey: true }); await fire(form(), 'submit');
  assert.equal(script(), null); assert.match(document.body.textContent, /This form is not working right now\. Reload the page or call \(941\) 866-4320\./);
  passed('Missing widget configuration fails visibly without loading a script');

  await setup(); await fire(form(), 'pointerdown'); await fire(script(), 'load');
  assert.match(document.body.textContent, /This form is not working right now\. Reload the page or call \(941\) 866-4320\./);
  await clickText('Retry verification'); await readyScript();
  passed('A script load without a usable API can recover');

  await setup({ ready: true }); autofill(); await fire(form(), 'submit');
  await act(async () => current().options['unsupported-callback']());
  await complete(); assert.equal(requests.length, 0);
  assert.equal(document.querySelector('button[type="submit"]').disabled, false);
  passed('Unsupported/error callbacks cancel pending submission and release the button');

  await setup(); await fire(form(), 'pointerdown');
  const pendingScript = script(); await act(async () => mounted.unmount()); mounted = null;
  await act(async () => { window.turnstile = api; pendingScript.dispatchEvent(new Event('load')); });
  assert.equal(instances.length, 0);
  passed('Unmounting during script load cannot render an orphan widget');

  console.log(`Verified ${cases} Turnstile lifecycle scenarios with synthetic data and no provider requests.`);
} finally {
  if (mounted) await act(async () => mounted.unmount());
  globalThis.setTimeout = realTimeout; globalThis.clearTimeout = realClear; Date.now = realNow;
  dom.window.close();
}
