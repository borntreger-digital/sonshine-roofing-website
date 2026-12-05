# Font loading

The application owns `@font-face` CSS and resource hints. This approach was
introduced while vinext 1.4.6 ignored `preload: false` and collected preloads in
a shared server registry. The installed 1.4.7 shim honors `preload: false` and
supports owner-scoped font entries. Keep the current application-owned delivery;
before reintroducing `next/font/local`, verify route-specific preloads in the
emitted Workers HTML and during client-side prefetching.

## Delivery

- `app/fonts.css` preserves the Tailwind interfaces `--font-inter`,
  `--font-candara` and `--font-allura`. Every downloaded face uses `swap`.
- `app/layout.tsx` preloads upright variable Inter and Latin Candara bold.
  Regular Candara is preloaded only at the desktop navigation breakpoint,
  `(min-width: 1024px)`. CSS may still request it on mobile when content uses it.
- Allura has no preload. Even a route-rendered React preload link is processed
  when vinext decodes a prefetched route, which caused contact-page visits to
  fetch Allura from a prefetched homepage. Its CSS face is requested only when
  the script tagline is actually rendered on the homepage.
- Italic Inter and Candara's extended characters also have no preload. The browser
  requests them when matching text uses them, including text below the fold.
- Font CSS and links share the generated asset manifest. Newly generated files
  use content-hashed names because `/fonts/` responses are cached immutably for
  one year. Never replace font bytes at an existing URL.

Inter's upright face advertises weights 400–700, preserving the previous
application's supported range. The unchanged 400 italic face remains separate.
Allura retains the existing face and synthetic-weight behavior.

Candara has two complementary subsets per weight. The common subset includes
Latin, extended Latin, combining marks, punctuation, currency and selected
symbols. Every other mapped character from the source stays in an extended
subset. The `unicode-range` values overlap only for combining marks, so accented
Latin, Greek and Cyrillic clusters can each shape within one face. This preserves all 761 mapped characters
per weight, including Greek and Cyrillic. Mixed-script text can request both
files; Latin-only pages request only the common file. The split preserves
glyph outlines, advances and OpenType layout features.

## Sources and regeneration

The variable Inter v20 Latin file was obtained on December 4, 2026 from Google's
[Inter CSS API](https://fonts.googleapis.com/css2?family=Inter:wght@400..700&display=swap),
using a modern Chrome user agent. The downloaded file is
`https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2`.
Its 48,432 bytes replace 96,744 bytes across the four original upright files.
Its mapped character set matches the originals. The upstream Inter license is
retained in `public/fonts/INTER-OFL.txt`.

The pre-existing Candara files are the subset sources. Original fonts remain
unchanged for regeneration and coverage checks; they are no longer referenced
by the application. Generated subsets retain their embedded name and license
metadata. Original Inter static files also remain as regression references.

The generator does not run during normal builds and does not download fonts.
Use a Python environment with `scripts/fonts/requirements.txt`, then:

```sh
python scripts/fonts/generate.py --arial-dir /path/to/reference-fonts
python scripts/fonts/generate.py --arial-dir /path/to/reference-fonts --check
npm run verify:fonts
```

The reference directory must contain `Arial.ttf`, `Arial Bold.ttf` and
`Arial Italic.ttf`. The original generation used the macOS supplemental fonts.
They are read for metrics and are never copied into the application. Reference
hashes are recorded in `lib/ui/font-assets.json`. `--check` fails if regenerated
assets, metadata or CSS differ. To deliberately replace Inter, pass
`--inter-source /path/to/new-variable.woff2`, review the new coverage and metrics,
and remove only obsolete generated assets after checking their references.

Fallback faces use locally installed Arial, with its common PostScript names
as alternatives. The generator compares frequency-weighted Latin advance
widths and sets size, ascent, descent and line-gap overrides from each target
font. Inter has separate measurements at 400, 500, 600 and 700, plus italic;
Candara has both weights, and Allura has its own fallback. Metrics reduce
movement but cannot make every word wrap identically. Devices without Arial
continue to the existing system-font stack. No system font is redistributed.

## Verification

`npm run verify:fonts` checks asset hashes, CSS URLs, Inter coverage,
and every mapped Candara character's coverage, outline and advance. The Workers
artifact verifier checks the initial HTML preload set in every rendered app
route, including media and CORS attributes. It catches unexpected initial
Allura, italic or extended-font hints. It cannot detect hints introduced by
client-side RSC prefetching. Verify a fresh contact-page visit with prefetching
enabled, then client navigation through home, contact and location pages, and
check actual network requests as well as the DOM.

Regeneration additionally compares every mapped Inter character's advance at
each upright weight with the corresponding original static face.

The source checker requires every original combining mark in both Candara
subsets, verifies shared glyphs in both files, and compares shaped positions
and outlines for Latin ligatures and decomposed Latin/Greek/Cyrillic accents.

For font changes, also run the repository's lint, both typechecks, Tailwind
checks, location component checks, a credentialed vinext build and runtime
verification. Compare desktop and mobile font requests, direct loads and
client navigation, and readable text with fonts delayed or blocked. Check
normal/italic text, headings, accented characters, Greek/Cyrillic text and
line wrapping. Use the same content, viewport and network conditions for
before/after timing comparisons; file savings alone do not establish an LCP
improvement. Keep the historical Next build compatible too.

## Verification on December 4, 2026

The isolated branch passed lint, both typechecks, Tailwind utility/CSS checks,
15 location component fixtures, React readiness, font source checks, and
deterministic regeneration. The vinext preview build checked font hints on
454 rendered routes; its isolated runtime suite also passed. The native Next
build and deployment contract passed, with matching CSS/preload URLs and no
duplicate font downloads in desktop/mobile contact-page checks. Next emits
duplicate equivalent HTML hints; the browser deduplicated those requests.

Cold Chrome comparisons at 390px and 1440px viewport widths:

| Page | Before | After | File-byte reduction |
| --- | --- | --- | --- |
| Home | 8 fonts / 292,708 bytes | 5 fonts / 190,572 bytes | 34.9% |
| Contact | 7 fonts / 266,220 bytes | 3 fonts / 139,044 bytes | 47.8% |

Heading/navigation/button heights matched the baseline; measured width
differences were at most 1/64 CSS pixel. Home, contact, a location hub, roof
repair, a blog article and instant quote had no font failures or horizontal
overflow in the checked viewports. Allura appeared only on the hero routes in
fresh-load checks. Blocked-font text remained readable, and decomposed accents
and ligatures had identical original/subset widths at both Candara weights.

A single diagnostic run delaying font responses by 1.8 seconds reduced observed
CLS from 0.0967 to 0.0014 at 390px and from 0.0353 to 0.0104 at 1440px. This was
an isolated font experiment, not a field result or a controlled overall speed
benchmark. The local browser harness could not render remote images, so the
screenshots establish typography rather than full image acceptance. The
separate runtime suite passed its synthetic image checks. No production
deployment, live lead submission or physical-device test was performed.

An independent subagent reviewed the implementation, assets and evidence.
Its suggestions to strengthen shared-mark regression checks, distinguish HTML
from browser verification, and remove unused fixture code were applied. The
reviewer rechecked the changes and reported no remaining actionable concerns.
