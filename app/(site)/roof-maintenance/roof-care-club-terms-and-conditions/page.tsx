import Section from '@/components/layout/Section';
import SmartLink from '@/components/utils/SmartLink';
import { getSiteSettings, getWebsitePageMetadata } from '@/lib/content/directus-site';
import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';

const PAGE_PATH = '/roof-maintenance/roof-care-club-terms-and-conditions';
const SEO_TITLE = 'Roof Care Club Terms and Conditions | SonShine Roofing';
const SEO_DESC =
  'Terms and conditions for the SonShine Roofing Roof Care Club maintenance membership.';

export async function generateMetadata(): Promise<Metadata> {
  return getWebsitePageMetadata({
    title: SEO_TITLE,
    description: SEO_DESC,
    path: PAGE_PATH,
  });
}

export const revalidate = false;

export default async function RoofCareClubTermsPage() {
  const settings = await getSiteSettings();
  return (
    <Section>
      <div className="container-edge py-10">
        <div className="not-prose mb-6">
          <SmartLink
            href="/roof-maintenance#roof-care-club"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 underline-offset-2 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Roof Care Club
          </SmartLink>
        </div>
        <div className="prose">
          <h1>Roof Care Club Terms and Conditions</h1>
          <p>
            <strong>Effective Date:</strong> 12/22/2026
          </p>
          <p>
            These Terms and Conditions (&quot;Terms&quot;) govern participation in the Roof Care
            Club maintenance membership (&quot;Membership&quot;) offered by{' '}
            <strong>SonShine Roofing Inc.</strong> (&quot;SonShine Roofing,&quot; &quot;we,&quot;
            &quot;us,&quot; or &quot;our&quot;). By enrolling in the Membership, paying for the
            Membership, renewing the Membership, or scheduling services under the Membership, you
            agree to these Terms. If you have a signed proposal, contract, or other written
            agreement with SonShine Roofing that directly conflicts with these Terms, the signed
            agreement will control to the extent of that conflict.
          </p>

          <h2>1. Membership Overview</h2>
          <p>
            The Roof Care Club is a preventative maintenance membership designed to help homeowners
            stay ahead of roofing issues through recurring inspections, photo documentation, and
            maintenance guidance. Membership benefits are intended for preventative care only.
            Membership does not guarantee the condition, performance, or remaining life of any roof,
            and it is not an insurance policy, warranty extension, or promise that repairs or
            replacement will not be needed.
          </p>

          <h2>2. Term Options, Pricing, and Billing</h2>
          <p>Roof Care Club is currently offered in the following term options:</p>
          <table>
            <thead>
              <tr>
                <th>Term</th>
                <th>Annual Price</th>
                <th>Total Billed</th>
                <th>Repair Discount</th>
                <th>Additional Inspection Benefit</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1 Year</td>
                <td>$189</td>
                <td>$189</td>
                <td>No discount</td>
                <td>No discount</td>
              </tr>
              <tr>
                <td>2 Years</td>
                <td>$179</td>
                <td>$358</td>
                <td>5% off eligible repairs</td>
                <td>50% off additional inspections</td>
              </tr>
              <tr>
                <td>3 Years</td>
                <td>$169</td>
                <td>$507</td>
                <td>10% off eligible repairs</td>
                <td>Additional inspections included at no extra charge</td>
              </tr>
            </tbody>
          </table>
          <p>
            All paid Membership terms are billed in advance unless otherwise stated in writing by
            SonShine Roofing. Pricing, discounts, and included benefits may change for future
            enrollments or renewals. Any such changes will not retroactively alter a Membership term
            that has already been paid for or activated unless required by law or agreed in writing.
          </p>
          <p>
            The 1-, 2-, and 3-year labels identify the number of future annual Roof Care Club
            inspections included with the Membership. The roof has already been inspected in
            connection with the retail, repair, or inspection service associated with enrollment.
            Accordingly, the first included Roof Care Club inspection is targeted for the first
            anniversary of the Membership effective date, and later included inspections are
            targeted for subsequent annual anniversaries.
          </p>
          <p>
            Benefits start on your Membership Effective Date. Unless otherwise stated in writing,
            your Membership expires at the end of your final Target Inspection Date, Eastern time.
            This is your first anniversary for a one-year plan, second for a two-year plan and third
            for a three-year plan. Section 8 explains the final inspection exception.
          </p>
          <p>Your Membership does not renew automatically. Contact our office to renew.</p>
          <p>
            Taxes, permit fees, third-party charges, and non-covered services are not included
            unless expressly stated.
          </p>

          <h2>3. Included Benefits</h2>
          <p>
            Unless otherwise stated in writing, each active Membership includes the following:
          </p>
          <ul>
            <li>
              The tier&apos;s included future annual Tip Top Roof Check-ups for the enrolled property
            </li>
            <li>SonShine Roofing&apos;s standard inspection checklist</li>
            <li>Photo documentation retained in the customer record</li>
            <li>General notes for maintenance planning and insurance reference</li>
            <li>
              One complimentary giftable roof inspection for each included future annual inspection
              period, subject to SonShine Roofing&apos;s service area, scheduling availability, and
              standard service limitations
            </li>
          </ul>
          <p>
            Membership benefits may evolve from time to time based on safety considerations,
            staffing, materials, service area limitations, or operational needs. Any material
            changes affecting future renewals will be communicated before renewal.
          </p>

          <h2>4. Complimentary Memberships for Existing Customers</h2>
          <p>
            SonShine Roofing may include complimentary Roof Care Club Memberships with certain
            services, including:
          </p>
          <ul>
            <li>
              <strong>Roof replacement customers:</strong> 2 years at no additional cost
            </li>
            <li>
              <strong>Roof repair customers:</strong> 1 year at no additional cost
            </li>
          </ul>
          <p>
            Complimentary Memberships apply only to the serviced property, have no cash value, are
            not redeemable for cash or credit, and are not transferable unless SonShine Roofing
            agrees otherwise in writing. If the underlying service agreement is canceled, rescinded,
            voided, or not completed, the related complimentary Membership may be canceled as well.
          </p>

          <h2>5. Target Inspection Dates, Scheduling Window, and Annual Inspection Use</h2>
          <p>
            Each Membership includes the number of future annual inspections identified by its tier:
            one for a 1-year Membership, two for a 2-year Membership, or three for a 3-year
            Membership.
          </p>
          <p>
            The <strong>&quot;Membership Effective Date&quot;</strong> is the enrollment, activation,
            or complimentary activation date reflected in SonShine Roofing&apos;s records. It marks
            the beginning of ancillary Membership benefits. The inspection completed in connection
            with the underlying customer job is not counted as one of the future annual Roof Care
            Club inspections purchased or provided by the Membership.
          </p>
          <p>
            A Member&apos;s <strong>&quot;Target Inspection Date&quot;</strong> is the annual
            anniversary of the Membership Effective Date for each included future inspection. For
            multi-year tiers, Target Inspection Dates repeat once per year until all included
            inspections have been offered. For example, a three-year plan has inspection targets on
            the first three anniversaries of your Membership Effective Date. The third anniversary
            is your last day of membership.
          </p>
          <p>
            You can request each included annual inspection from 30 calendar days before its Target
            Inspection Date through 4 p.m. Eastern on the 30th calendar day after it. The first day,
            target date and final day all count, including weekends and holidays. Our office must
            receive your request by the deadline. The appointment can follow.
          </p>
          <p>
            We honor timely requests even if weather, safety concerns, access restrictions, office
            closures or our schedule delay the visit. This protection excludes delays caused by your
            failure to respond, cooperate with scheduling or provide safe access.
          </p>
          <p>
            If we receive no request within this window and approve no exception under Section 6,
            we may treat that year&apos;s inspection as <strong>forfeited</strong>. A forfeited
            inspection:
          </p>
          <ul>
            <li>does not roll over into a later annual inspection period,</li>
            <li>does not create a credit, refund, or cash value,</li>
            <li>does not extend the Membership term, and</li>
            <li>
              does not entitle the Member to an additional inspection outside the applicable
              annual inspection period.
            </li>
          </ul>
          <p>
            Courtesy reminders may be sent by email, phone, or text, but Members remain responsible
            for tracking their own Target Inspection Dates and keeping their contact information
            current. Failure to receive a reminder does <strong>not</strong> extend the scheduling
            window, revive a forfeited inspection, or waive these Terms.
          </p>
          <p>
            If a Target Inspection Date falls on a date that does not exist in a given year, such as
            February 29, the Target Inspection Date for that year will be deemed to fall on the last
            calendar day of that month unless SonShine Roofing determines another reasonable
            equivalent date.
          </p>

          <h2>6. Exceptions to the Scheduling Window</h2>
          <p>
            If you know you need an exception to the Section 5 window, please ask at least 15
            calendar days before your Target Inspection Date. Our office considers emergencies,
            canceled appointments and missed visits individually, even when advance notice is
            impossible.
          </p>
          <p>Exceptions:</p>
          <ul>
            <li>
              are reviewed <strong>case by case</strong>,
            </li>
            <li>
              are granted or denied in the <strong>sole discretion of SonShine Roofing</strong>, and
            </li>
            <li>
              may be conditioned on factors such as account status, prior communication, weather,
              seasonal workload, property access, and appointment availability.
            </li>
          </ul>
          <p>
            An approved exception applies only to the specific annual inspection period and
            circumstance for which it is granted unless SonShine Roofing confirms otherwise in
            writing. Approval of one exception does not guarantee approval of future exceptions and
            does not permanently change the Member&apos;s Target Inspection Date unless SonShine
            Roofing expressly agrees in writing.
          </p>
          <p>Late exception requests may be denied.</p>

          <h2>7. Scheduling, Access, and Service Conditions</h2>
          <p>
            All inspections are by appointment only and subject to availability. Members agree to
            provide SonShine Roofing with safe, reasonable access to the property, including access
            to the roof, driveway, yard, gates, and any other areas reasonably necessary to perform
            the inspection.
          </p>
          <p>
            The Member is responsible for informing SonShine Roofing in advance of any known
            hazards, animals, locked gates, access restrictions, fragile surfaces, active leaks,
            electrical concerns, unsafe structural conditions, or other conditions that could affect
            safety or scheduling.
          </p>
          <p>
            Tell us if your primary phone number or email address changes. If you do not update us
            by the request deadline in Section 5, we may withdraw benefits at our discretion.
          </p>
          <p>
            SonShine Roofing may reschedule, delay, decline, or discontinue service if weather
            conditions, unsafe roof conditions, restricted access, site hazards, force majeure
            events, governmental restrictions, or other circumstances outside our reasonable control
            make inspection unsafe, impractical, or impossible.
          </p>

          <h2>8. Lapse, Non-Use, and Good Standing</h2>
          <p>
            Benefits require good standing. Except for the final inspection described below, they
            also require an active Membership. We may suspend, postpone or deny benefits for failed
            payment, cancellation or other loss of good standing.
          </p>
          <p>
            After expiration, you can still request your final included inspection within the
            Section 5 window or under an approved Section 6 exception. You do not need to renew.
            Expiration alone will not cancel a timely request or prevent a later booking or visit.
            This exception does not extend discounts, giftable inspections or other benefits.
          </p>

          <h2>9. Limitations and Exclusions</h2>
          <p>
            Membership benefits do not include roof repair, roof replacement, emergency service,
            storm response, interior work, structural corrections, code upgrades, or any other
            labor, materials, or services unless separately proposed and authorized.
          </p>
          <p>
            Inspection findings, notes, photos, and recommendations are informational in nature and
            reflect conditions observed at the time of service. They are not a guarantee that
            concealed conditions do not exist or that new conditions will not develop after the
            inspection.
          </p>
          <p>
            Membership does not create a fiduciary duty, ongoing monitoring obligation, or duty to
            remind Members when inspections are due beyond any reminder SonShine Roofing may choose
            to provide as a courtesy.
          </p>

          <h2>10. Discounts and Eligible Services</h2>
          <p>
            Any repair or inspection discounts associated with a Membership apply only to eligible
            services performed by SonShine Roofing during an active Membership term and only for the
            enrolled property, unless SonShine Roofing agrees otherwise in writing.
          </p>
          <p>Discounts:</p>
          <ul>
            <li>have no cash value,</li>
            <li>are not redeemable for prior work,</li>
            <li>are not retroactive,</li>
            <li>
              may not be combined with other offers unless SonShine Roofing expressly allows it, and
            </li>
            <li>
              do not apply to excluded services, third-party charges, permits, taxes, or other
              non-discountable items.
            </li>
          </ul>

          <h2>11. Cancellations, Transfers, and Refunds</h2>
          <p>
            A Member may request cancellation in writing. Unless otherwise required by law or
            expressly stated in a signed agreement, paid Memberships are generally{' '}
            <strong>non-refundable once the Membership term has begun</strong>, especially where
            pricing reflects advance commitment and reserved service value over time.
          </p>
          <p>
            Memberships are non-transferable and apply only to the enrolled property unless SonShine
            Roofing approves a transfer in writing.
          </p>
          <p>
            Complimentary Memberships are promotional in nature, are not refundable, and may be
            canceled if the underlying qualifying service agreement is canceled, rescinded, or
            otherwise invalidated.
          </p>

          <h2>12. Changes to These Terms</h2>
          <p>
            SonShine Roofing may update these Terms from time to time. Updated Terms will be posted
            on this page with a revised Effective Date. Continued participation in the Membership
            after updated Terms are posted constitutes acceptance of those updated Terms, unless a
            separate signed agreement provides otherwise.
          </p>

          <h2>13. Contact Information</h2>
          <address className="not-italic">
            <div>
              <strong>{settings?.brandLegalName ?? 'SonShine Roofing'}</strong>
            </div>
            {settings ? (
              <>
                <div>{settings.address.street}</div>
                <div>
                  {settings.address.city}, {settings.address.region} {settings.address.postalCode}
                </div>
                <div>Phone: {settings.phone}</div>
                <div>Email: {settings.email}</div>
              </>
            ) : null}
          </address>
        </div>
      </div>
    </Section>
  );
}

export const dynamic = 'force-static';
