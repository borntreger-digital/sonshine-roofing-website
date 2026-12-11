# GTM dataLayer reference

Native HTTP requests use `details.projectType`. All site-owned analytics category
fields use `project_type`. Do not use the HTTP property path as a GTM variable.
The four supported values are `repair`, `retail`, `inspection`, and `something-else`.

## Conversion values and events

`lib/lead-capture/conversion-values.ts` is the sole numeric USD value configuration.
Values must be finite, nonnegative numbers with at most two decimal places; zero
is valid. Category determines value. Roof age, material, attribution, page and
form variant do not change it.

| Category | Form choice |
| --- | --- |
| `repair` | Roof Repair |
| `retail` | Roof Replacement |
| `inspection` | Roof Inspection |
| `something-else` | Something Else |

Contact and hero forms require a choice. Service-specific forms supply a fixed
category. Replacement and financing pages use `retail`; repair and inspection
pages use their corresponding categories. Referrals always use `retail`.

After `/api/lead` accepts contact, referral, or special-offer submissions, the
thank-you page emits the conversion event from the stored submission context:

```ts
{
  event: 'ads_lead_submit',
  project_type: 'retail',
  conversion_value: LEAD_CONVERSION_VALUES.retail,
  currency: 'USD',
  lead_id: 'sri_...',
  form_location: '/roof-replacement-sarasota-fl',
  city: 'Sarasota',
  zip: '34240'
}
```

Missing city and ZIP are null. Feedback does not produce this event. The earlier
submission events are separate:

| Form | Event | Category field |
| --- | --- | --- |
| Contact / embedded estimate | `lead_form_submitted` | `project_type` from the form choice |
| Referral | `referral_submitted` | `project_type: 'retail'` |
| Special offer | `special_offer_claimed` | `project_type` from the captured offer |
| QuickQuote | `lead_form_submitted` | `project_type: 'retail'` |
| Feedback | `feedback_submitted` | No project category |

Referral success retains `page: '/homeowner-referral-program'`. Special-offer
success retains `offer_slug` and `offer_code`.

## Native HTTP contract

The v2 request retains `formType`, `contact`, `source`, `smsConsent`, `antiSpam`,
submission timestamp and lead ID. The shared builder and API select only the
current details for each form:

| formType | details fields |
| --- | --- |
| `contact-lead` | `projectType`, `notes`, optional `formVariant` |
| `referral` | `projectType`, `referredHomeowner`, `notes` |
| `special-offer` | `projectType`, `offerSlug`, `offerCode`, optional `offerTitle` and `discount` |
| `feedback` | `rating`, `message` |

For contact and embedded-estimate requests, blank or missing notes and address2
become `"Not provided"`. Embedded estimates retain their other address
placeholders. Referral notes remain directly under details; the homeowner's
address2 is under `details.referredHomeowner`. Both receive the same blank-value
default. Entered text is trimmed and preserved. Special offers and feedback do
not acquire notes or address objects.

A referral's submitter identity lives in `contact`. The referred homeowner lives
in `details.referredHomeowner`, with their name, phone and address. The submitter
makes explicit project and marketing SMS choices for their own phone; both start
unselected. The shared disclosure version remains `sms-consent-v1`. Feedback
continues to send no/no because it does not collect SMS permission.

The API accepts canonical referral category `retail` directly. Unknown or missing
categories fail validation. Contact categories still normalize the separately
supported `maintenance` alias to `inspection`. The existing origin, bounded-body,
honeypot, Turnstile, phone and webhook authentication checks remain in place.

## Special-offer snapshot contract

Directus `special_offers.project_type` owns each offer's category. Exactly
`retail`, `repair`, and `inspection` are supported. Every published client offer
in the build requires a valid category, including expired, non-featured and
noindex records. Both CMS capture and sealed-snapshot validation enforce it.
CMS edits take effect through a new build and deployment.

The offer page passes the captured category to the form. The browser sends it
as `details.projectType`. The API resolves `details.offerSlug` against the same
deployed snapshot and rejects unknown slugs or mismatched categories before
verification or delivery. It forwards the snapshot category to n8n without a
runtime Directus request. Thank-you context uses that same request category.

Special-offer conversions include `offer_slug` and `offer_code` as well as the
standard fields. Their numeric value uses the shared category configuration.
No per-offer amount or additional Ads classification is needed.

| Additional event | When | Parameters |
| --- | --- | --- |
| `special_offer_form_view` | Once at 10% viewport visibility | `offer_slug` |
| `special_offer_form_start` | First input change or submit attempt | `offer_slug` |
| `special_offer_form_error` | Validation, verification, transport or expiration failure | `offer_slug`, `error_type`, `error_fields` |

Error fields are allowlisted names, never entered values or error messages.
Views/starts reset when a different form mounts. Failed requests do not produce
a claimed event. Existing Meta events and analytics enablement gates remain.

## QuickQuote

The site-owned bridge translates vendor `qq_form_submit_success` into
`lead_form_submitted` and `ads_lead_submit`, both with `project_type: 'retail'`.
It uses the shared numeric value, `/instant-quote` location and null city/ZIP.
Its sessionStorage/memory lead-ID guards and attribution hydration remain.
QuickQuote uses its own provider request schema, not `/api/lead` or `/thank-you`.
The vendor-owned submission body is unchanged. Isolated previews disable it to
avoid live submissions.

## Attribution, duplicate handling and delivery boundaries

The thank-you context and converted-ID storage are retained. Cookies last 90
days; localStorage context has no time-based expiry. Direct thank-you visits
without valid context emit nothing. Refreshes and category/value changes do not
replay converted IDs. Queued events flush when GTM loads under existing gates.
SMS permission is separate from analytics enablement.

Click IDs and UTMs retain their 90-day attribution contract and are forwarded
when present. They do not gate conversion emission. CTA clicks, phone-link
clicks, validation failures and lender links are not successful submissions.

GTM must read `project_type`, `conversion_value`, `currency` and `lead_id` and use
the appropriate category triggers. Current external GTM/Ads configuration has
not been verified by this source change. Website event emission is not proof
of Ads matching or receipt. n8n routes native requests by `formType` and receives
camelCase `details.projectType`; it does not calculate this browser conversion
value. Webhook acceptance does not independently prove CRM creation or email
delivery. External configuration changes require their own authorization.

## Verification

Use the repository's pinned Node/npm versions. Relevant checks are
`verify:landing-conversions`, `verify:project-choices`, `verify:referral-feedback`,
`verify:special-offer-flow`, `verify:verification-provider`,
`verify:form-verification` and `verify:request-body-limits`. The provider checks
mock deployed offer lookup, verification and delivery; they cover valid offer
categories, unknown slugs, mismatches and optional-value normalization.

`verify:lead-runtime` requires a freshly built compatible standalone artifact;
an older artifact does not validate current source. Tests use synthetic data and
mocked or isolated delivery. Baseline lint, type and applicable runtime checks
remain required before release. None of these checks establish live delivery.
