import assert from 'node:assert/strict';
import { createReactFixture } from './lib/react-fixture.mjs';

const mocks = {};
const fixture = createReactFixture(mocks);
const { React, act, load, mount, render, close } = fixture;
globalThis.FormData = window.FormData;
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'synthetic-public-widget';

const navigation = [];
const search = new URLSearchParams();
mocks['next/navigation'] = {
  usePathname: () => '/fixture', useSearchParams: () => search,
  useRouter: () => ({ push: (url) => navigation.push(url) }),
};
mocks['@/lib/content/site-settings-context'] = {
  useSiteSettings: () => ({ phone: '(941) 866-4320', phoneHref: 'tel:+19418664320' }),
};
mocks['@/components/lead-capture/useUtmParams'] = { useUtmParams: () => ({}) };
mocks['@/components/media/StaticMediaProvider'] = { __esModule: true, default: () => null };
mocks['@/components/dynamic-content/project/ProjectTestimonial'] = { __esModule: true, default: () => null };
mocks['@/lib/telemetry/gtm'] = { pushToDataLayer() {} };
mocks['@/lib/telemetry/meta'] = { trackMetaPixel() {} };
mocks['@/lib/lead-capture/thank-you'] = { redirectToThankYou: (payload) => navigation.push(payload) };

const host = (tag) => ({ children, ...props }) => {
  for (const key of ['initial', 'animate', 'exit', 'transition', 'layout', 'variants', 'whileInView', 'viewport', 'proseGuard']) delete props[key];
  return React.createElement(tag, props, children);
};
mocks['@/components/utils/SmartLink'] = { __esModule: true, default: host('a') };
const motion = new Map();
mocks['framer-motion'] = {
  motion: new Proxy({}, { get: (_target, key) => {
    if (!motion.has(key)) motion.set(key, host(key));
    return motion.get(key);
  } }),
  AnimatePresence: ({ children }) => children,
  LayoutGroup: ({ children }) => children,
  useReducedMotion: () => true,
};
mocks['next/dynamic'] = {
  __esModule: true,
  default: (loader) => loader.toString().includes('Turnstile')
    ? load('components/lead-capture/Turnstile.tsx').default : () => null,
};

let instances = [];
const api = {
  render(container, options) {
    const iframe = document.createElement('iframe');
    iframe.title = 'Synthetic verification';
    container.appendChild(iframe);
    const id = instances.length;
    instances.push({ iframe, options, removed: false });
    return id;
  },
  remove(id) { instances[id].removed = true; instances[id].iframe.remove(); },
};
const script = () => document.querySelector('script[src*="challenges.cloudflare.com"]');
const alive = () => instances.filter((instance) => !instance.removed);
const fire = (element, type) => act(async () => element.dispatchEvent(new Event(type, { bubbles: true, cancelable: true })));
async function reset(Component, props = {}) {
  await fixture.clean();
  document.head.innerHTML = '';
  document.cookie = 'ss_financing_calc=; Max-Age=0; path=/';
  document.cookie = 'ss_lead_contact_ready=; Max-Age=0; path=/';
  delete window.turnstile;
  instances = [];
  await mount(Component, props);
}
async function ready() {
  assert.ok(script(), 'Interaction requests the shared verification script');
  await act(async () => { window.turnstile = api; script().dispatchEvent(new Event('load')); });
}
let checks = 0;
const pass = (name) => { checks++; console.log(`PASS ${name}`); };

try {
  const forms = [
    ['EstimateRequestForm', 'lead-form/EstimateRequestForm', {}, 'focusin'],
    ['ContactLeadForm selectable', 'lead-form/ContactLeadForm', { project: { mode: 'select', options: ['repair', 'retail', 'maintenance', 'something-else'] }, sourcePage: '/contact-us' }, 'pointerdown'],
    ['ContactLeadForm fixed', 'lead-form/ContactLeadForm', { project: { mode: 'fixed', value: 'repair' }, sourcePage: '/roof-repair', title: 'Fixture', submitLabel: 'Submit' }, 'input'],
    ['ReferralForm', 'referral/ReferralForm', {}, 'change'],
    ['SpecialOfferForm', 'special-offer/SpecialOfferForm', { offerCode: 'FIXTURE', offerSlug: 'fixture', offerTitle: 'Fixture' }, 'keydown'],
    ['TellUsWhyForm', 'feedback/TellUsWhyForm', {}, 'submit'],
    ['MonthlyEstimator', 'financing/MonthlyEstimator', {}, 'click'],
  ];
  for (const [name, path, props, event] of forms) {
    const Component = load(`components/lead-capture/${path}.tsx`).default;
    await reset(Component, props);
    // Let the financing flow's initial effects/rAF run: it must not self-activate.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 30)));
    assert.equal(script(), null, `${name} does not load provider code before interaction`);
    assert.equal(alive().length, 0);
    assert.doesNotMatch(document.body.textContent, /Verification starts when you use the form/);
    const form = document.querySelector('form');
    assert.ok(form, `${name} renders a native form`);
    const disclosures = document.querySelector('[data-form-disclosures]');
    if (name !== 'ReferralForm' && name !== 'MonthlyEstimator') {
      assert.ok(disclosures, `${name} retains its informational disclosures`);
      assert.equal(document.querySelectorAll('[data-form-disclosures]').length, 1, `${name} renders one shared disclosure`);
      assert.equal(disclosures.querySelectorAll('a[href="/privacy-policy"]').length, 1, `${name} retains one privacy link`);
      assert.equal(disclosures.closest('[data-form-card]'), null, `${name} disclosures sit outside the visual card`);
      assert.ok(document.querySelector('[data-form-card]').compareDocumentPosition(disclosures) & Node.DOCUMENT_POSITION_FOLLOWING,
        `${name} disclosures follow the card in reading order`);
      if (name !== 'TellUsWhyForm') {
        assert.equal(form.querySelectorAll('[data-form-card] input[type="radio"]').length || document.querySelectorAll('[data-form-card] input[type="radio"]').length, 4,
          `${name} keeps both interactive consent choices inside the card`);
        assert.equal(disclosures.querySelectorAll('p').length, 1, `${name} consolidates the SMS copy into one paragraph`);
        for (const meaning of [
          /Selecting Yes authorizes SonShine Roofing to send SMS messages for that choice/,
          /Message frequency varies/,
          /STOP to opt out at any time/,
          /HELP for help/,
          /Message\/data rates apply/,
          /By submitting, you authorize us to contact you about your project/,
          /never share your personal information with third parties for marketing purposes/,
          /Consent is not a condition of purchase/,
        ]) assert.match(disclosures.textContent, meaning, `${name} preserves each disclosure meaning`);
        assert.equal((disclosures.textContent.match(/STOP/g) ?? []).length, 1, `${name} does not duplicate the opt-out disclosure`);
        assert.equal(disclosures.querySelectorAll('a[href="/sms-terms-and-conditions"]').length, 1);
        assert.equal(form.querySelectorAll('input[type="radio"]:checked').length, 0, `${name} does not preselect consent`);
      } else {
        assert.match(disclosures.textContent, /reach out to you about your feedback/);
        assert.doesNotMatch(disclosures.textContent, /Selecting Yes|SMS messages|STOP|Message\/data rates/);
        assert.equal(disclosures.querySelector('a[href="/sms-terms-and-conditions"]'), null);
      }
    }
    const target = event === 'submit' ? form : form.querySelector('input:not([type="hidden"]):not([name="company"]),button');
    if (event === 'click') await fixture.click(target);
    else await fire(target, event);
    await ready();
    assert.equal(alive().length, 1, `${name} activates exactly one widget`);
    const widget = alive()[0];
    await act(async () => widget.options.callback(`synthetic-${name}`));
    assert.equal(form.querySelector('[name="cfToken"]').value, `synthetic-${name}`);
    assert.equal(navigation.length, 0, 'Verification success alone cannot submit or navigate');
    if (form.querySelector('[name="smsProjectConsent"]')) {
      await fixture.click(form.querySelector('[name="smsProjectConsent"][value="yes"]'));
      await fixture.click(form.querySelector('[name="smsMarketingConsent"][value="no"]'));
      assert.equal(form.querySelector('[name="smsProjectConsent"]:checked').value, 'yes');
      assert.equal(form.querySelector('[name="smsMarketingConsent"]:checked').value, 'no');
      await fixture.click(form.querySelector('[name="smsProjectConsent"][value="no"]'));
      assert.equal(form.querySelector('[name="smsMarketingConsent"]:checked').value, 'no', `${name} keeps permissions independent`);
      assert.equal(navigation.length, 0, 'Changing consent cannot submit or navigate');
    }
    if (name === 'MonthlyEstimator') {
      await act(async () => new Promise((resolve) => setTimeout(resolve, 125)));
      assert.match(document.body.textContent, /Question 2 of 9/);
      assert.equal(alive()[0], widget, 'Quiz steps preserve the same verified widget');
      assert.equal(form.querySelector('[name="cfToken"]').value, `synthetic-${name}`);
    }
    await fixture.clean();
    assert.ok(widget.removed, `${name} removes its widget on unmount`);
    pass(`${name}: idle, first ${event}, hidden token, no automatic lead, cleanup`);
  }

  const Turnstile = load('components/lead-capture/Turnstile.tsx').default;
  function Siblings() {
    return React.createElement(React.Fragment, null, ...['first', 'second'].map((name) =>
      React.createElement('form', { id: name, key: name },
        React.createElement('input', { name: 'email' }), React.createElement(Turnstile))));
  }
  await reset(Siblings);
  const first = document.getElementById('first');
  const second = document.getElementById('second');
  await fixture.click(first.querySelector('input'));
  await ready();
  assert.equal(alive().length, 1);
  assert.equal(first.querySelectorAll('iframe').length, 1);
  assert.equal(second.querySelectorAll('iframe').length, 0, 'Interacting with one form never activates its sibling');
  await act(async () => alive()[0].options.callback('synthetic-first'));
  await fire(second.querySelector('input'), 'pointerdown');
  assert.equal(document.querySelectorAll('script[src*="challenges.cloudflare.com"]').length, 1);
  assert.equal(alive().length, 2);
  await act(async () => alive()[1].options.callback('synthetic-second'));
  assert.equal(first.querySelector('[name="cfToken"]').value, 'synthetic-first');
  assert.equal(second.querySelector('[name="cfToken"]').value, 'synthetic-second');
  pass('Sibling forms activate independently while sharing one loader');

  function HydrationFixture({ show }) {
    return React.createElement('form', null,
      React.createElement('input', { name: 'email' }),
      show ? React.createElement(Turnstile) : null);
  }
  await reset(HydrationFixture, { show: false });
  await act(async () => document.querySelector('input').focus());
  await render(HydrationFixture, { show: true });
  await ready();
  assert.equal(alive().length, 1);
  pass('Focus already inside a form before widget hydration still activates verification');

  await reset(HydrationFixture, { show: true });
  await render(HydrationFixture, { show: false });
  await fire(document.querySelector('input'), 'input');
  assert.equal(script(), null);
  pass('Unmounted deferred widgets remove their form interaction listeners');

  function StrictFixture() {
    return React.createElement(React.StrictMode, null, React.createElement(HydrationFixture, { show: true }));
  }
  await reset(StrictFixture);
  assert.equal(script(), null);
  await fire(document.querySelector('input'), 'keydown');
  await ready();
  assert.equal(alive().length, 1);
  pass('Strict Mode keeps default activation deferred without duplicate live widgets');

  const contact = load('lib/lead-capture/contact-lead.ts');
  const emptyConsent = { smsProjectConsent: '', smsMarketingConsent: '' };
  const consentErrors = contact.validateSmsConsentDraft(emptyConsent);
  assert.deepEqual(Object.keys(consentErrors).sort(), ['smsMarketingConsent', 'smsProjectConsent']);
  assert.deepEqual(contact.validateSmsConsentDraft({ smsProjectConsent: 'no', smsMarketingConsent: 'no' }), {});
  const SmsConsentFields = load('components/lead-capture/shared/SmsConsentFields.tsx').default;
  const changes = [];
  await reset(SmsConsentFields, {
    ...emptyConsent, errors: consentErrors,
    onChange: (field, value) => changes.push([field, value]), disclosureMode: 'none', showFooter: false,
  });
  assert.equal(document.querySelectorAll('fieldset').length, 2);
  assert.equal(document.querySelectorAll('input:checked').length, 0);
  for (const element of document.querySelectorAll('fieldset, input')) {
    for (const attribute of ['aria-labelledby', 'aria-describedby']) {
      for (const id of (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean)) {
        assert.ok(document.getElementById(id), `${attribute} retains its target ${id}`);
      }
    }
  }
  for (const field of ['smsProjectConsent', 'smsMarketingConsent']) {
    for (const value of ['yes', 'no']) await fixture.click(document.querySelector(`input[name="${field}"][value="${value}"]`));
  }
  assert.deepEqual(changes, [
    ['smsProjectConsent', 'yes'], ['smsProjectConsent', 'no'],
    ['smsMarketingConsent', 'yes'], ['smsMarketingConsent', 'no'],
  ]);
  pass('Separate consent choices retain blank defaults, required answers, No/No acceptance, live controls, and error ARIA');

  const { VERIFICATION_FAILURE_MESSAGE } = load('lib/lead-capture/verification.ts');
  assert.equal(VERIFICATION_FAILURE_MESSAGE, 'This form is not working right now. Reload the page or call (941) 866-4320.');
  globalThis.fetch = async () => Response.json({ ok: false, error: 'Turnstile: timeout-or-duplicate' }, { status: 400 });
  assert.equal((await contact.submitLead({})).error, VERIFICATION_FAILURE_MESSAGE);
  globalThis.fetch = async () => Response.json({ ok: false, code: 'verification_failed', error: 'Synthetic unavailable provider' }, { status: 503 });
  assert.equal((await contact.submitLead({})).error, VERIFICATION_FAILURE_MESSAGE);
  globalThis.fetch = async () => Response.json({ ok: false, error: 'Please check your address.' }, { status: 400 });
  assert.equal((await contact.submitLead({})).error, 'Please check your address.');
  assert.deepEqual(contact.mapLeadApiFieldErrors({ 'antiSpam.cfToken': ['Synthetic verification failure'], 'contact.email': ['Invalid email'] }),
    { cfToken: VERIFICATION_FAILURE_MESSAGE, email: 'Invalid email' });
  pass('Verification recovery copy is exact while unrelated field/API errors remain intact');

  await reset(HydrationFixture, { show: true });
  await fire(document.querySelector('input'), 'focusin');
  await ready();
  await act(async () => alive()[0].options['error-callback']());
  assert.match(document.querySelector('[role="alert"]').textContent, /This form is not working right now\. Reload the page or call \(941\) 866-4320\./);
  assert.equal(document.querySelector('[name="cfToken"]').value, '');
  await act(async () => alive()[0].options.callback('synthetic-recovered'));
  assert.equal(document.querySelector('[role="alert"]'), null);
  pass('Native consumers show the exact failure message and clear it after token recovery');

  const { useVerificationRecovery } = load('components/lead-capture/shared/useVerificationRecovery.ts');
  function RecoveryFixture({ message }) {
    const [error, setError] = React.useState(message);
    const [fields, setFields] = React.useState({ cfToken: VERIFICATION_FAILURE_MESSAGE, email: 'Keep this email error' });
    const onTokenChange = useVerificationRecovery(setError, setFields);
    return React.createElement('form', null,
      React.createElement('input', { name: 'email' }),
      React.createElement('output', { 'data-errors': '' }, JSON.stringify({ error, fields })),
      React.createElement(Turnstile, { onTokenChange }));
  }
  for (const message of [VERIFICATION_FAILURE_MESSAGE, 'Keep this business error']) {
    await reset(RecoveryFixture, { message });
    await fire(document.querySelector('input'), 'focusin');
    await ready();
    assert.equal(JSON.parse(document.querySelector('[data-errors]').textContent).error, message);
    await act(async () => alive()[0].options.callback('synthetic-recovery'));
    assert.deepEqual(JSON.parse(document.querySelector('[data-errors]').textContent), {
      error: message === VERIFICATION_FAILURE_MESSAGE ? null : message,
      fields: { email: 'Keep this email error' },
    });
  }
  pass('Late token recovery clears only stale verification feedback, not field or business errors');

  console.log(`Verified ${checks} form-verification contracts with synthetic data and no provider requests.`);
} finally {
  await close();
}
