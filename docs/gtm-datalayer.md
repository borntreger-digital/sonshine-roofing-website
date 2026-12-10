# GTM dataLayer reference

The website emits `ads_lead_submit` through two paths. Contact and replacement
referral forms and special-offer coupon forms emit it from `/thank-you` after
`/api/lead` accepts an eligible request. QuickQuote emits it directly when its vendor reports success. Webhook
acceptance is not independent confirmation of CRM creation, email delivery or
Google Ads processing.

## Editable base values

Edit **`lib/lead-capture/conversion-values.ts`** to change the four USD amounts,
then run `npm run verify:landing-conversions` and the relevant checks before
building and deploying the site. This is the sole numeric value configuration
for ordinary forms, replacement referrals, special offers and QuickQuote. Values must be finite,
nonnegative numbers with at most two decimal places; zero is valid.

`projectType` is the only valuation input for every eligible form.
Special offers capture their type from Directus as described below. Roof age, roof material, page,
form variant, attribution and financing amount do not change it. The API and
owned browser forms use these exact values:

| `projectType` | Form choice | Temporary `lead_type` |
| --- | --- | --- |
| `repair` | Roof Repair | `roof_repair` |
| `retail` | Roof Replacement | `roof_replacement` |
| `inspection` | Roof Inspection | `roof_repair` |
| `something-else` | Something Else | `other` |

The contact and hero forms require an explicit choice. Service-specific forms
supply a fixed type: replacement and financing landing pages use `retail`,
repair pages use `repair`, and the inspection page uses `inspection`. The hero
uses text-only choices and keeps its existing missing-address envelope for the
current n8n receiver. Referral supplies `retail`; QuickQuote emits `retail`.
The organic `/financing` page has no form; its lender content and payment
examples remain. The removed calculator's form type is no longer accepted.

Google Ads tags read the emitted value dynamically. A deployed config edit does
not update Google Ads fallback values or audience rules. The December 10, 2026
read-only account audit found audience rules adding $200 or $300 to matching
conversions. The owner retained them, so the website config supplies **base**
values, including the zero base value for Something Else.

## Event contract

```ts
{
  event: 'ads_lead_submit',
  projectType: 'retail',
  conversion_value: LEAD_CONVERSION_VALUES.retail,
  currency: 'USD',
  lead_id: 'sri_...',
  lead_type: 'roof_replacement',
  form_location: '/roof-replacement-sarasota-fl',
  city: 'Sarasota',
  zip: '34240'
}
```

`lead_id` remains the transaction/order ID. `city` and `zip` are null when absent
or placeholders. `form_location` identifies the source page but does not affect
value. `current_roof_type` and `roof_age_bucket` have been removed. New stored
thank-you context contains project type rather than roof qualification fields.

The shared event still requires an eligible successful submission. Its ordinary
form types are `contact-lead` and `referral`; special offers are eligible with
their captured offer project type. `feedback` and the retired `financing-calculator`
are excluded. Missing/unsupported project types do not produce an ordinary Ads
event. API failures produce no success event or redirect.
The existing honeypot behavior is unchanged.

## First-pass compatibility and deferred account work

The website routing remains compatible with the last observed published GTM
container (version 38, rechecked December 10, 2026). It has repair and replacement form tags on
`ads_lead_submit`, filtered by `lead_type`. Both read `conversion_value` and
`lead_id`; repair reads `currency`, while replacement uses literal USD.

Until the separately authorized GTM/Ads pass is published, inspection uses
`lead_type=roof_repair`. This now applies to inspections selected on contact and
hero forms too; these generic inspection choices previously matched neither
form tag. Something Else emits its configured zero base value with `other`, but
has no matching existing Ads tag.

The second pass is planned to add dedicated **Primary** inspection and Something
Else actions and publish four mutually exclusive GTM triggers using canonical
`projectType`. Existing repair/replacement actions remain. GTM/Ads changes remain
a separate pass. The owner manages n8n and its Resend email bodies separately.

The n8n route accepts the new contact details and routes on `formType`. Its
SonShine email HTML is stored in n8n's Resend nodes. The owner manages that
workflow and its email bodies separately; these source changes do not update
either. n8n does not calculate or upload this browser conversion value.

## Legacy context and duplicate handling

Old `maintenance` input normalizes to `inspection` at the API and browser-context
boundaries; no new producer emits `maintenance`. The API drops retired roof and
calculator detail keys, plus help topics, preferred contact and best-time
fields. Contact/hero producers, events and success cookies no longer manufacture
those uncollected parameters; notes, address, attribution and SMS consent remain.
Old replacement referrals missing project type are normalized to `retail`.
Unrecognized stored project values fail closed, and
retired calculator submissions/contexts are rejected/excluded rather than
reclassified.

The existing converted-ID store is preserved, so changing the value config does
not replay converted leads. Ordinary dedupe retains the latest 100 IDs; its
cookie duration is 90 days. LocalStorage context has no time-based expiry, so do
not treat the cookie duration as a localStorage migration timer. Direct thank-you
visits without stored context emit nothing. Queued events flush after GTM loads,
subject to the existing analytics loader gates. SMS permission is not an
analytics consent gate.

Click IDs (`gclid`, `gbraid`, `wbraid`) and UTM values retain their 90-day attribution
contract and are forwarded when present. They do not determine conversion
eligibility. Do not count CTA/phone-link clicks, validation failures or lender
button clicks as successful form submissions.

## QuickQuote

The owned wrapper translates vendor `qq_form_submit_success` into
`lead_form_submitted` and one `ads_lead_submit`, both with `projectType=retail`.
The Ads event uses the shared config and `/instant-quote` location. Its existing
sessionStorage/memory lead-ID guards and attribution hydration remain. The
wrapper does not pass through `/api/lead` or `/thank-you`; the vendor's own
submission and delivery contracts are outside this website change. The
QuickQuote widget is disabled in isolated previews to avoid live submissions.

## Special-offer coupon funnel

Offer forms emit the following custom events through the existing GTM queue:

| Event | When | Parameters |
| --- | --- | --- |
| `special_offer_form_view` | Once when at least 10% of the form enters the viewport | `offer_slug` |
| `special_offer_form_start` | Once on the first input change or submission attempt | `offer_slug` |
| `special_offer_form_error` | A submission fails validation, verification, transport, or the expiration check | `offer_slug`, `error_type`, `error_fields` |
| `special_offer_claimed` | The lead API accepts a request | Existing `offer_slug`, `offer_code` |

`error_type` is `validation`, `verification`, `submission`, or `expired`.
`error_fields` contains only allowlisted field names, never values or error
messages. Views/starts reset when a different offer form mounts. A failed
request does not emit `special_offer_claimed`; an accepted request is not proof
of email delivery. The existing Meta `Lead` event remains.

Directus `special_offers.project_type` owns each offer's classification. Its
single-choice dropdown permits exactly `retail`, `repair` and `inspection`,
with a CMS default of `repair`. Every published client offer included in the
build must have a valid type, including expired, non-featured and `noindex`
records. Fresh CMS capture and sealed/cached snapshot reads reject missing or
invalid types. The shared website value config supplies the amount; Directus
has no per-offer conversion-value field. CMS type changes require a new site
build/deployment; value-config changes use the same deployment boundary.

After API acceptance, the form stores the captured type with its offer slug and
code in browser-only thank-you context. The API/n8n offer payload remains
unchanged. `/thank-you` emits the same project classification and value as an
ordinary lead, through the existing lead-ID dedupe and GTM queue:

```ts
{
  event: 'ads_lead_submit',
  lead_type: 'roof_repair',
  projectType: 'repair',
  conversion_value: LEAD_CONVERSION_VALUES.repair,
  currency: 'USD',
  lead_id: 'sri_...',
  form_location: '/special-offers/example-offer',
  offer_slug: 'example-offer',
  offer_code: 'EXAMPLE',
  city: null,
  zip: null
}
```

Repair and retail offers match the existing repair and replacement tags.
Inspection offers temporarily use the repair tag, exactly like ordinary
inspection leads; the later canonical `projectType` trigger separates them.
There is no separate `special_offer` Ads classification or offer-only action.
The `offer_slug` and `offer_code` fields remain useful business context.
No contact PII is added. Click IDs do not gate emission. Invalid stored context
without a supported offer project type emits nothing; no type or amount is
invented. Changing a type or the shared value config does not replay a converted
lead ID.

Use accepted requests divided by form views for completion rate, and accepted
requests divided by starts for form completion. Segment by `offer_slug` and the
analytics platform's device/acquisition dimensions. GTM/GA4 event forwarding and
report configuration belong to the external analytics control plane; dataLayer
emission alone does not configure a GA4 report. Respect the existing analytics
enablement gates.

## Verification

Use the repository's pinned Node/npm versions. Local checks include:

- `npm run verify:landing-conversions`: all four config-driven values across page
  contexts, legacy normalization, missing/unsupported/excluded contexts, delayed
  GTM, storage fallback, and no duplicate/replayed leads.
- `npm run verify:special-offer-flow`: required CMS and re-sealed snapshot project types,
  route-to-form propagation, browser-only metadata, shared config values including
  zero, normal tag routing, no click-ID requirement, no PII and duplicate suppression.
- `npm run verify:project-choices`: rendered contact/hero choices, required
  selection, payloads, validation focus, retries, and the direct QuickQuote bridge.
- `npm run verify:verification-provider`: actual API normalization, field errors,
  retired inputs, unaffected offer/feedback validation and provider failure guards.
- `npm run verify:form-verification`, `npm run verify:referral-feedback`, and
  `npm run verify:lead-runtime`: retain affected verification and delivery checks.

These checks use synthetic data and mocked or isolated local delivery. They do
not establish live CRM/email delivery or Google Ads receipt. Repository baseline
and applicable production-runtime checks still apply before release. Deployment
and all external-system changes require their own authorization.
