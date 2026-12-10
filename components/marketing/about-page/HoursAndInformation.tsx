import { listCoverageAreas } from '@/lib/content/locations';
import SmartLink from '@/components/utils/SmartLink';
import { Accordion, accordionTitleClass } from '@/components/ui/Accordion';
import { AccordionGroup } from '@/components/ui/AccordionGroup';
import { OFFICE_HOURS_LONG, PHONE_HOURS_LABEL } from '@/lib/contact-hours';
import { getSiteSettings, type SiteSettingsLink } from '@/lib/content/directus-site';

const pStyles = 'text-lg list-disc pl-5 space-y-1 marker:text-slate-400';
const linkStyles = 'text-(--brand-blue) icon-affordance';

function SettingsLinks({ items }: { items: SiteSettingsLink[] }) {
  return (
    <ul className={pStyles}>
      {items.map((item) => (
        <li key={`${item.label}:${item.href ?? ''}`}>
          {item.href ? (
            <SmartLink
              href={item.href}
              title={item.label}
              aria-label={item.label}
              className={linkStyles}
              showExternalIcon={/^https?:\/\//i.test(item.href)}
              data-icon-affordance={/^https?:\/\//i.test(item.href) ? 'up-right' : undefined}
            >
              {item.label}
            </SmartLink>
          ) : (
            item.label
          )}
        </li>
      ))}
    </ul>
  );
}

export async function HoursAndInformation() {
  const settings = await getSiteSettings();

  return (
    <AccordionGroup title="Hours and Information" headingId="hours-and-information" className="not-prose my-8">
        <Accordion
          summary={<h3 className={accordionTitleClass}>Hours of Operation</h3>}
          proseBody={false}
        >
          <div className="mt-2 space-y-4 text-lg text-slate-700">
            <div className="space-y-1">
              <p className="font-semibold text-slate-900">Office</p>
              <p className="text-slate-600">{OFFICE_HOURS_LONG.weekday}</p>
              <p className="text-slate-600">{OFFICE_HOURS_LONG.weekend}</p>
            </div>
            <p className="text-slate-600">
              <span className="font-semibold text-slate-900">Phone</span>, {PHONE_HOURS_LABEL}
            </p>
          </div>
        </Accordion>

        <Accordion
          summary={<h3 className={accordionTitleClass}>Service Areas</h3>}
          proseBody={false}
        >
          <SettingsLinks items={listCoverageAreas().map(area => ({ label: area.name, href: area.href }))} />
        </Accordion>

        <Accordion
          summary={<h3 className={accordionTitleClass}>Brands</h3>}
          proseBody={false}
        >
          <SettingsLinks items={settings?.brandsUsed ?? []} />
        </Accordion>

        <Accordion
          summary={<h3 className={accordionTitleClass}>Associations</h3>}
          proseBody={false}
        >
          <SettingsLinks items={settings?.associations ?? []} />
        </Accordion>

        <Accordion
          summary={<h3 className={accordionTitleClass}>Payment Types</h3>}
          proseBody={false}
        >
          <SettingsLinks items={settings?.paymentMethods ?? []} />
        </Accordion>

        <Accordion
          summary={<h3 className={accordionTitleClass}>Roofing Services</h3>}
          proseBody={false}
        >
          <SettingsLinks items={settings?.services ?? []} />
        </Accordion>

        <Accordion
          summary={<h3 className={accordionTitleClass}>Languages</h3>}
          proseBody={false}
        >
          <ul className={pStyles}>
            {settings?.languagesServed.map((language) => (
              <li key={language}>{language}</li>
            ))}
          </ul>
        </Accordion>

        <Accordion
          summary={<h3 className={accordionTitleClass}>Discounts</h3>}
          proseBody={false}
        >
          <SettingsLinks items={settings?.discounts ?? []} />
        </Accordion>
    </AccordionGroup>
  );
}
