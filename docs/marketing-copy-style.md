# Marketing copy style

The About, Roof Repair, Roof Replacement, Roof Inspection, Roof Maintenance,
Financing, and Homeowner Referral Program pages share the Option B treatment in
`components/marketing/Copy.module.css`. It uses the existing Candara headings,
Inter body font, and brand colors.

| Role | Below 768px | 768px and wider |
| --- | --- | --- |
| H1 | Existing 48px size | Existing 60px / 72px sizes |
| H2 | 30px / 1.2 | 36px / 1.2 |
| H3 | 20px / 1.3 | 24px / 1.3 |
| H4 | 18px / 1.4 | 20px / 1.4 |
| Narrative | 18px / 30px | 18px / 30px |
| Secondary copy | 16px / 26px | 16px / 26px |
| Captions and disclosures | 14px / 22px | 14px / 22px |
| Hero lead | 18px / 30px | 20px / 32px |

Use an 18px gap between paragraphs, 8px between list items, 16px / 20px after
H2s, 12px / 16px after H3s, and 40px / 64px between major copy sections.
H1 line height is 1.1. Headings use weight 700.

Apply `flow` to a static copy container: its direct headings, paragraphs, lists,
and figures receive the rhythm. Use the named heading/body classes when markup
needs a wrapper. Keep utility spacing aligned with the same values. Do not put
the copy rules on the global `.prose` class or expand selectors to every nested
heading: people, projects, FAQs, quizzes, and other interactive modules keep
their own presentation. Static service accordion bodies opt in explicitly;
their disclosure controls remain unchanged.

Shared `Hero`, `EvenSimplerLeadForm`, and `ResourcesQuickLinks` changes are
opt-in through `typography="marketing"`, `copyStyle`, and `unboxed`. Other routes
retain their existing defaults.

Use sentence case for questions, sentences, and instructions (for example,
“What does it cost to repair a roof?” and “Choose a roof financing plan”). Use
Title Case for short labels (“What We Do”, “Local & Family-Owned”, “How It
Works”). Preserve proper names. Edit text rather than using a CSS case
transformation; CMS-authored titles are outside this local copy convention.

Use brand blue to emphasize a short heading phrase on a light background and
cyan on a dark hero. Avoid adding bold throughout paragraphs. About deliberately
retains one bold promise: “we will NEVER sell you something you don't need.”
Its narrative is unboxed; the shared sidebar keeps its boxed presentation.
The eight information disclosures and team cards remain intact.

When changing this treatment, check computed sizes and actual gaps at desktop,
tablet, and narrow mobile widths. Check disclosure keyboard operation and any
affected tabs or calculators. Follow the repository's lint, type, Tailwind,
Workers build, and runtime validation requirements.
