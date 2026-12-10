import copyStyles from '@/components/marketing/Copy.module.css';
import { Accordion, accordionTitleClass } from "@/components/ui/Accordion";
import { AccordionGroup } from "@/components/ui/AccordionGroup";

const decisionSections = [
    {
        id: "repair",
        heading: "Repair when...",
        items: [
            {
                summary: "The damage is localized",
                description:
                    "A few missing shingles, a small leak, or minor flashing issues can often be fixed without needing a full tear-off.",
            },
            {
                summary: "The roof is relatively new",
                description:
                    "If your roof is under 10–12 years old and generally in good shape, targeted repairs can extend its life without breaking the bank.",
            },
            {
                summary: "You’re not seeing recurring issues",
                description:
                    "If this is your first leak or concern—and not part of a pattern—repairing the trouble spot may be all that’s needed.",
            },
            {
                summary: "Your budget is tight (but the roof still has life)",
                description:
                    "Repairs can be a cost-effective short-term solution when full replacement isn’t financially feasible—just know it’s a Band-Aid, not a cure-all.",
            },
            {
                summary: "You need to buy time for other priorities",
                description:
                    "Selling soon? Planning a full remodel later? Repairs can bridge the gap while keeping your home protected and insurable.",
            },
        ],
    },
    {
        id: "replace",
        heading: "Replace when...",
        items: [
            {
                summary: "The roof is nearing the end of its lifespan",
                description:
                    "Most shingle roofs last 15–25 years. If yours is in that range (or older), a full replacement may be smarter than patchwork repairs.",
            },
            {
                summary: "You’re seeing widespread damage",
                description:
                    "Curling shingles, granule loss, sagging areas, or multiple leaks suggest structural wear that a patch can’t fix.",
            },
            {
                summary: "There’s repeated or chronic leaking",
                description:
                    "If you’ve had more than one leak in different areas, it usually means the whole system is breaking down—not just one bad spot.",
            },
            {
                summary: "Storm damage is severe or insurance-covered",
                description:
                    "After a hurricane or major windstorm, replacing the roof might be your best route—especially if a public adjuster confirms your policy will cover it.",
            },
            {
                summary: "You want to boost home value or energy efficiency",
                description:
                    "A new roof adds curb appeal, resale value, and can even reduce insurance premiums—especially with updated underlayments and ventilation.",
            },
        ],
    },
] as const;

export default async function RepairVsReplace() {
    return (
        <>
            <h2 id="repair-vs-replace" className={`${copyStyles.heading} ${copyStyles.sectionHeading} scroll-mt-28`}>
                Repair vs. Replace
            </h2>
            <div className="grid items-start gap-4 md:grid-cols-2">
                {decisionSections.map(({ id, heading, items }) => (
                    <AccordionGroup key={id} title={heading} headingLevel={3} headingId={`decision-${id}`} className="not-prose">
                        {items.map(({ summary, description }) => (
                            <Accordion key={summary} summary={<h4 className={accordionTitleClass}>{summary}</h4>} proseBody={false}>
                                <p>{description}</p>
                            </Accordion>
                        ))}
                    </AccordionGroup>
                ))}
            </div>
        </>
    );
}
