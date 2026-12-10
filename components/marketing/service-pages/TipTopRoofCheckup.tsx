import copyStyles from '@/components/marketing/Copy.module.css';
import clsx from 'clsx';
import { Accordion, accordionTitleClass } from '@/components/ui/Accordion';
import { AccordionGroup } from '@/components/ui/AccordionGroup';

type RoofCheckupSection = {
  key: string;
  title: string;
  items: readonly { label: string; why: string }[];
};

export const ROOF_CHECKUP_SECTIONS: readonly RoofCheckupSection[] = [
  {
    "key": "exterior",
    "title": "Exterior Inspection",
    "items": [
      {
        "label": "Check for visible wood rot or insect damage",
        "why": "Compromised fascia or soffit can allow leaks and pests and weaken flashing."
      },
      {
        "label": "Check gutters and waterways for debris",
        "why": "Clogged gutters can force water under shingles and against fascia, causing leaks and rot."
      },
      {
        "label": "Check for damage caused by other trades",
        "why": "Dish mounts, cable fasteners, and old repairs can puncture the roof's waterproofing layer."
      },
      {
        "label": "Check flashing around chimneys, vents, caps, and similar features",
        "why": "Leaks often occur at roof transitions. We check the flashing that helps keep these areas sealed."
      },
      {
        "label": "Check nails and installation materials",
        "why": "Backed-out or over-driven fasteners can create paths for water."
      },
      {
        "label": "Check underlayment condition and material",
        "why": "Underlayment helps protect the roof deck from wind-driven rain. Damage can let water reach the deck."
      },
      {
        "label": "Check gutter and downspout condition",
        "why": "We check that gutters and downspouts carry water away from the roof and home."
      },
      {
        "label": "Check shingles for granule wear and loss",
        "why": "Excessive granule loss exposes asphalt to UV damage and can shorten shingle life."
      },
      {
        "label": "Check for exposed fasteners and other roofing problems",
        "why": "Unsealed fasteners and open seams can let water in."
      },
      {
        "label": "Check for moss, algae, and fungus-like growth",
        "why": "Growth can trap moisture and shorten roof life if left untreated."
      },
      {
        "label": "Check for damaged caulking",
        "why": "Dried or cracked sealant can fail in sun and rain. We note damaged areas and recommend touch-ups."
      }
    ]
  },
  {
    "key": "attic",
    "title": "Attic Inspection",
    "items": [
      {
        "label": "Check for visible water damage",
        "why": "Darkened sheathing, moldy insulation, and rusted fasteners can show that the decking has been wet."
      },
      {
        "label": "Check attic ventilation",
        "why": "Balanced intake and exhaust help prevent heat and moisture buildup that can shorten the life of shingles and underlayment."
      },
      {
        "label": "Check for wood rot, insect activity, or fungus-like growth",
        "why": "We notify you of any wood rot, insect activity, or fungus-like growth we spot. Early awareness helps you plan repairs before these issues spread."
      }
    ]
  },
  {
    "key": "interior",
    "title": "Interior Inspection",
    "items": [
      {
        "label": "Check for signs of water and moisture",
        "why": "Discoloration or damp spots can appear before exterior leaks are obvious. Finding them early can help protect drywall and insulation."
      },
      {
        "label": "Check ceilings, walls, and windows for stains",
        "why": "Brown rings, bubbling paint, and warped trim can point to a leak and help us trace its source."
      }
    ]
  },
  {
    "key": "safety",
    "title": "Other Safety Concerns",
    "items": [
      {
        "label": "Check for visible structural or environmental concerns",
        "why": "We flag visible issues such as sagging framing, storm damage, or unsafe access so you can address them."
      },
      {
        "label": "Check for visible non-roof concerns",
        "why": "We document visible concerns outside the roof's scope so you can contact the appropriate trade."
      }
    ]
  }
];

type TipTopRoofCheckupProps = {
  className?: string;
};

export default function TipTopRoofCheckup({ className }: TipTopRoofCheckupProps) {
  return (
    <section
      className={clsx('not-prose @container', copyStyles.section, className)}
      aria-labelledby="roof-checkup-heading"
    >
      <h2 id="roof-checkup-heading" className={`${copyStyles.heading} mb-6`}>
        What We Look For
      </h2>
      <p className="text-lg my-6">Our roof inspections consist of 18 detailed checkpoints, each with its own purpose detailed below.</p>
      {ROOF_CHECKUP_SECTIONS.map(({ key, title, items }) => (
        <AccordionGroup
          key={key}
          id={`checklist-${key}`}
          title={title}
          headingId={`checklist-${key}-heading`}
          headingLevel={3}
          count={`${items.length} checkpoints`}
          className="my-6"
        >
          {items.map(({ label, why }) => (
            <Accordion key={label} summary={<h4 className={accordionTitleClass}>{label}</h4>} proseBody={false}>
              <p>{why}</p>
            </Accordion>
          ))}
        </AccordionGroup>
      ))}
    </section>
  );
}
