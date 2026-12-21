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

Missing city and ZIP are null. These events record the earlier submission.

| Form | Event | Category field |
| --- | --- | --- |
| Contact / embedded estimate | `lead_form_submitted` | `project_type` from the form choice |
| Referral | `referral_submitted` | `project_type: 'retail'` |
| Special offer | `special_offer_claimed` | `project_type` from the captured offer |
| QuickQuote | `lead_form_submitted` | `project_type: 'retail'` |

Referral success retains `page: '/homeowner-referral-program'`. Special-offer
success retains `offer_slug` and `offer_code`.

## Retired feedback tracking

The website no longer emits `feedback_submitted`. The [lead API](../OPS.md)
rejects stale feedback requests before verification and delivery. Check that
a rejection never starts a success redirect, Meta Contact or Ads event and
that old feedback data on the thank-you page cannot produce a conversion.

`/reviews` redirects before rendering, so it no longer generates a website
page view. Shlink counts visits to the short link only. Direct visits to
`/reviews` bypass Shlink, and no click proves that a review was posted.

Check the published GTM container and GA4 for triggers, key events and reports
specific to the retired form. Preserve history, shared tags, other lead events
and attribution. Confirm which dependencies are exclusive before disabling
anything.

## Manual enhanced conversions for native forms

Native contact, embedded-estimate, referral and special-offer conversions add an
optional `ads_user_data` object to the existing `ads_lead_submit` message. Google
Ads consumes it through the manual **User-Provided Data** variable
`userProvidedData`. These values are unhashed. Google handles hashing; the site
trims values, normalizes email (including Gmail/Googlemail local-part dots), and
formats structurally valid US phone numbers as `+1` followed by ten digits. The
matching adapter never changes the operational lead/CRM payload.

```ts
{
  event: 'ads_lead_submit',
  // Existing category, value, currency, lead ID, location and offer fields.
  ads_user_data: {
    email: 'alex@example.test',
    phone_number: '+12025550123',
    address: {
      first_name: 'Alex',
      last_name: 'Example',
      street: '123 Example St',
      city: 'Sarasota',
      region: 'FL',
      postal_code: '34240',
      country: 'US'
    }
  }
}
```

Create the following GTM variables as **Data Layer Variable, Version 2**, with
**no default value**, then select them in the matching manual fields:

| Suggested GTM variable | Data Layer Variable Name | Manual field |
| --- | --- | --- |
| DLV – EC email | `ads_user_data.email` | Email |
| DLV – EC phone | `ads_user_data.phone_number` | Phone number |
| DLV – EC first name | `ads_user_data.address.first_name` | First name |
| DLV – EC last name | `ads_user_data.address.last_name` | Last name |
| DLV – EC address1 | `ads_user_data.address.street` | Street address |
| DLV – EC city | `ads_user_data.address.city` | City |
| DLV – EC state | `ads_user_data.address.region` | Region |
| DLV – EC ZIP | `ads_user_data.address.postal_code` | Postal code |
| DLV – EC country | `ads_user_data.address.country` | Country |

Attach `userProvidedData` to the existing Google Ads conversion tags' user-data
input (`user_data` / enhanced-conversion field, depending on the actual tag UI).
Retain category triggers, values, currency and lead-ID transaction handling. Do
not create a second conversion tag. Review other references and automatic
collection settings so they do not unintentionally supply a different identity.
The authenticated GTM/Ads configuration has not been changed or verified here.

### Available fields and identity

- Full contact/service/landing forms supply the submitter's contact fields and
  collected property address. The owner confirmed all property addresses are US.
- Embedded estimates and special offers supply names, email and phone. No new
  address fields were added. A complete address match is not claimed without
  the required names, ZIP and country.
- Referrals supply only the referrer's `contact` identity. They never use the
  referred homeowner's identity or property, even if an address is present in
  an unexpected top-level payload.
- Empty values and routing placeholders (`Not provided`,
  `notprovided@example.com`) are omitted. ZIP remains a string. Country is set
  only when a real property-address component is available.
- Rejected submissions and stale feedback data produce no enhanced data or Ads conversions.
- QuickQuote enrichment is excluded. Its existing base conversion remains; the
  shared delivery path clears the EC namespace for that conversion as well.

### Short-lived handoff and event lifecycle

`lib/lead-capture/enhanced-conversions.ts` extracts an allowlist after native
submission acceptance, when `persistThankYouContext` runs before the redirect.
Only the new `ss_ads_user_data_v1` **sessionStorage** record contains the contact
handoff. Entries are keyed by lead ID and expire ten minutes after acceptance.
They are never added to thank-you URLs, cookies or long-lived localStorage.

The thank-you event consumes and removes its entry before delivery. Expired,
malformed or inaccessible data falls back to the normal base conversion.
Duplicate or ineligible contexts discard their pending entry without replaying
it. Active-page timers clean expired records; after navigation/tab suspension,
reads also enforce expiry and prune records. sessionStorage has no native TTL:
an inactive page can retain expired bytes until cleanup next runs or the browser
ends that page session, but those bytes are not eligible for conversion use.

Pending GTM events keep their enhanced data in a private, expiring in-memory
handoff, not on `window.__gtmQueue`. Timer expiry drops only that data; the base
conversion remains queued. The same deadline is checked again when GTM flushes,
including when background-tab timers were delayed.

The central delivery path pushes, in order:

1. `{ ads_user_data: null }` to clear the previous nested GTM model.
2. The conversion event with its current `ads_user_data`, or explicit `null`.
3. `{ ads_user_data: null }` to clear the model for later events.

GTM evaluates event variables in queue order. Manual DLVs must be read for the
conversion event, not in a later custom asynchronous callback. Validate this
with the actual tags in GTM Preview before publishing. All site-owned Ads lead
events, including QuickQuote and no-data events, use this same reset path. This
prevents Version 2 recursive merging from retaining a prior lead's address.
Clearing the GTM model does not erase dataLayer history or copies another script
has already made. The data layer is readable by scripts running on the page.

`buildAdsLeadDataLayerEvent` and the thank-you development display remain based
on the non-contact context. Only delivery attaches the private handoff.
`gtm.ts` debug logs include event names only. The new object is not added to
submission events or Meta calls. GTM must not forward it through ordinary GA4
parameters, custom dimensions, logs or catch-all analytics tags.

Existing analytics enablement and Google consent controls remain unchanged; no
cookie banner was added. SMS permission is separate. Review actual
`ad_user_data` settings and disclosure/terms coverage before publication rather
than interpreting the form's SMS choices as advertising consent.

### QuickQuote exclusion

The December 11, 2026 investigation of the current public vendor loader found
that structured autocomplete address fields live in private React state, while
the DOM exposes a formatted address. Its `qq_form_submit_success` can also fire
after non-reCAPTCHA database and CRM errors. Four isolated actual-script probes
confirmed success events with either or both requests returning HTTP 500.

No DOM adapter, network interception or private React access was introduced.
Reconsider enrichment only after a supported interface provides structured
submitted data and reliable acceptance/attempt association. Repairing the
existing vendor success-event measurement limitation is a separate scope.

### Validation and rollout

Run `npm run verify:enhanced-conversions` for synthetic normalization, native form
families/categories, referral identity, storage and queue lifetime/failure,
deduplication, GTM model isolation, QuickQuote exclusion and debug/log privacy.
It uses no network requests. Existing native-form suites verify that failed
submissions do not reach the success redirect.

After an authorized website deployment, use GTM Preview with authorized test
submissions to inspect each native conversion's nine variables and manual
`userProvidedData`. Confirm the Google request carries populated encoded
matching data, not an empty `tv.1~em`; inspect other destinations for unintended
PII. Check native-to-native and native-to-QuickQuote transitions, partial data,
delayed loading, refresh dedupe and existing denied-consent behavior. Publish
GTM only after the emitting website and tag mappings are ready. Review Ads
diagnostics roughly 48 hours later. Tag transport does not prove matching or
attribution. Keep prior website/GTM revisions available for rollback.

References checked December 11, 2026:
[Google GTM manual setup and diagnostics](https://support.google.com/google-ads/answer/13262500?hl=en),
[Google user-data fields and formatting](https://support.google.com/google-ads/answer/13258081?hl=en),
[data-layer queue ordering](https://developers.google.com/tag-platform/tag-manager/datalayer),
[customer data policy](https://support.google.com/adspolicy/answer/7475709?hl=en),
[consent settings](https://developers.google.com/tag-platform/security/guides/consent).

## Native HTTP contract

The v2 request retains `formType`, `contact`, `source`, `smsConsent`, `antiSpam`,
submission timestamp and lead ID. The shared builder and API select only the
current details for each form:

| formType | details fields |
| --- | --- |
| `contact-lead` | `projectType`, `notes`, optional `formVariant` |
| `referral` | `projectType`, `referredHomeowner`, `notes` |
| `special-offer` | `projectType`, `offerSlug`, `offerCode`, optional `offerTitle` and `discount` |

Contact and embedded-estimate requests include `address.address2`. Referrals
include `details.referredHomeowner.address2`. A blank or missing second line
travels as JSON `null` in both the browser request and the n8n webhook.
The [lead contract](../OPS.md#normalized-v2-payload) covers older forms and
trimming. Blank `details.notes` and the other address placeholders still use
`"Not provided"`. Special offers have no notes or address objects.

A referral's submitter identity lives in `contact`. The referred homeowner lives
in `details.referredHomeowner`, with their name, phone and address. The submitter
makes explicit project and marketing SMS choices for their own phone; both start
unselected. The shared disclosure version remains `sms-consent-v1`.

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
`verify:form-verification`, `verify:enhanced-conversions` and
`verify:request-body-limits`. Check successful contact, offer and referral
events against the table above with synthetic click IDs and UTMs. Confirm
that each eligible lead ID converts once and QuickQuote keeps its retail
conversion without native enhanced data. The provider checks
mock deployed offer lookup, verification and delivery; they cover valid offer
categories, unknown slugs, mismatches and optional-value normalization.

`verify:lead-runtime` requires a freshly built compatible standalone artifact;
an older artifact does not validate current source. Tests use synthetic data and
mocked or isolated delivery. Baseline lint, type and applicable runtime checks
remain required before release. None of these checks establish live delivery.
