# Lead Operations

This document is the operational contract for public lead delivery. Deployment
configuration and general smoke checks live in [DEPLOY.md](DEPLOY.md).

## Ingress and forwarding

- Browser forms submit JSON to `POST /api/lead`.
- When `ALLOWED_ORIGIN` is populated, the route rejects requests whose present
  Origin or Referer origin is not in the comma-separated allowlist. Requests
  with neither header continue to validation.
- After origin and bounded JSON checks, a stale `formType=feedback` request
  receives HTTP 400 with office contact guidance, even if the honeypot is
  filled. It reaches neither Turnstile nor n8n. The retired form cannot
  create an inquiry or transfer a message, rating or contact details.
- Active forms retain the silent honeypot response. Otherwise the route
  validates the v2 payload, verifies `antiSpam.cfToken` with Cloudflare
  Turnstile and forwards the normalized payload to n8n.
- n8n receives `Content-Type: application/json`, the shared secret in
  `x-ss-secret`, and the canonical site origin.
- Forwarding times out after seven seconds. Upstream rejection or timeout is
  returned as a failed API response; the route does not claim success first.

Required server variables:

- `N8N_WEBHOOK_URL`
- `N8N_WEBHOOK_SECRET`
- `TURNSTILE_SECRET_KEY`

`ALLOWED_ORIGIN` is optional but should contain the production apex and `www`
origins in production.

The native webhook in `Website Lead Router` must allow only the three form
types below. Stop retired, missing and unknown types before logging, CRM
creation or email. Verify the [deployment sequence](DEPLOY.md#lead-delivery-n8n)
when changing the receiver. A webhook acknowledgment alone cannot confirm
downstream delivery.

QuickQuote uses a separate webhook. Its vendor script submits to QuickQuote
and the site translates the vendor success event into analytics events.

## Normalized v2 payload

The route requires:

- `version: "v2"`
- `sri_lead_id`
- `formType`: `contact-lead`, `special-offer` or `referral`
- `submittedAt`
- `source.page`
- `contact.firstName`, `contact.lastName`, a valid `contact.email`, and a
  complete US `contact.phone`
- `smsConsent.projectSms` and `smsConsent.marketingSms`, each `yes` or `no`
- `antiSpam.cfToken`

The route derives `lead_source` as `google_ads` when `gclid`, `gbraid`, or
`wbraid` is present; otherwise it uses `seo`. It also fixes
`smsConsent.disclosureVersion` to `sms-consent-v1`.

Optional source fields are `gclid`, `gbraid`, `wbraid`, `utm_source`,
`utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `landing_page`,
`referrer`, `ua`, and `tz`. Optional address fields are `address1`, `address2`,
`city`, `state`, and `zip`. `details` is form-specific, and
`antiSpam.hp_field` is the supported nested honeypot.

Additional validation:

- Contact leads require `details.projectType`: `repair`, `retail`, `inspection`,
  or `something-else`. Both generic forms require an explicit service choice.
- Referral requires `details.projectType: retail`; the submitter identity is
  `contact`, the homeowner is `details.referredHomeowner`, and notes are
  `details.notes`.
- Old `maintenance` values normalize to `inspection`. Contact/referral payloads
  drop retired roof qualification and calculator detail keys. Missing/unsupported
  contact project types fail validation. The removed `financing-calculator`
  form type is no longer accepted.
- The hero retains its missing-address envelope because the current n8n
  receiver reads the address properties directly.
- Referral requires a complete US phone number at
  `details.referredHomeowner.phone`.
- Referral forms require explicit SMS choices for the submitter, with no
  preselected answer.
- Contact and embedded estimate requests include `address.address2`. Referrals
  include `details.referredHomeowner.address2`. Both the browser and API send
  JSON `null` for missing, null, empty or whitespace-only second lines. They
  also treat the exact trimmed placeholder `Not provided` from older forms
  as null on line 2. Other unit text is trimmed and preserved.
- Blank notes and the remaining address placeholders still use `Not provided`.
- Special offers require a slug and `details.projectType` matching the
  deployed snapshot. The API rejects unknown slugs and mismatches before
  verification/delivery and forwards that captured category without a live CMS
  request. HTTP uses `details.projectType`; analytics uses `project_type`.

## Safety

Lead payloads contain contact, address, attribution, and consent data. The route
also processes the client IP for Turnstile verification but does not add it to
the normalized n8n payload. Do not log payloads, copy real submissions into
fixtures, or use real customer data for testing. Production submissions, n8n
executions, and workflow changes require explicit authorization; use synthetic
data when testing is authorized.
