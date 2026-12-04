"""Regenerate versioned font assets and measured Arial fallbacks; never runs at build time."""

import argparse
import hashlib
import io
import json
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "lib/ui/font-assets.json"
AVERAGE_TEXT = "aaabcdeeeefghiijklmnnoopqrrssttuvwxyz      "
# Broad Latin policy, independent of today's CMS text. Everything else in the
# original Candara character map is retained in a complementary font file.
LATIN_RANGES = [(0x20, 0x24F), (0x300, 0x36F), (0x1E00, 0x1EFF),
                (0x2000, 0x206F), (0x20A0, 0x20CF), (0x2100, 0x214F),
                (0x2190, 0x2193)]
LATIN = {c for start, end in LATIN_RANGES for c in range(start, end + 1)} | {
    0xFEFF, 0xFFFD, 0x2212, 0x2215,
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def unicode_range(points):
    runs = []
    for point in sorted(points):
        if runs and point == runs[-1][1] + 1:
            runs[-1][1] = point
        else:
            runs.append([point, point])
    return ", ".join(f"U+{start:X}" + (f"-{end:X}" if end != start else "")
                     for start, end in runs)


def subset_bytes(source, points):
    font = TTFont(source, recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.name_legacy = True
    worker = subset.Subsetter(options=options)
    worker.populate(unicodes=points)
    worker.subset(font)
    assert set(font.getBestCmap()) == points, "Subsetting lost mapped characters"
    output = io.BytesIO()
    font.save(output)
    return output.getvalue()


def metrics(font, fallback):
    def average_width(face):
        cmap = face.getBestCmap()
        return sum(face["hmtx"].metrics[cmap[ord(c)]][0] for c in AVERAGE_TEXT) / len(AVERAGE_TEXT)
    adjust = (average_width(font) / font["head"].unitsPerEm) / (
        average_width(fallback) / fallback["head"].unitsPerEm)
    os2 = font["OS/2"]
    ascent, descent, gap = (os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap) if (
        os2.fsSelection & (1 << 7)) else (font["hhea"].ascent, font["hhea"].descent, font["hhea"].lineGap)
    units = font["head"].unitsPerEm * adjust
    return {"size-adjust": f"{adjust * 100:.4f}%",
            "ascent-override": f"{abs(ascent) / units * 100:.4f}%",
            "descent-override": f"{abs(descent) / units * 100:.4f}%",
            "line-gap-override": f"{gap / units * 100:.4f}%"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inter-source", type=Path, help="Downloaded Inter v20 Latin variable WOFF2")
    parser.add_argument("--arial-dir", type=Path, required=True,
                        help="Directory with Arial.ttf, Arial Bold.ttf and Arial Italic.ttf; never copied")
    parser.add_argument("--check", action="store_true", help="Verify generated output without writing")
    args = parser.parse_args()
    previous = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    inter_source = args.inter_source or ROOT / "public" / previous["assets"]["inter"]["url"].lstrip("/")
    inter_bytes = inter_source.read_bytes()
    outputs = {}
    assets = {}

    def asset(key, stem, data, points=None, existing=None):
        url = existing or f"/fonts/{stem}.{digest(data)[:12]}.woff2"
        outputs[ROOT / "public" / url.lstrip("/")] = data
        assets[key] = {"url": url, "bytes": len(data), "sha256": digest(data)}
        if points is not None:
            assets[key]["unicodeRange"] = unicode_range(points)
        return assets[key]

    asset("inter", "inter-v20-latin-variable", inter_bytes)
    italic_path = ROOT / "public/fonts/inter-v20-latin-italic.woff2"
    asset("interItalic", "", italic_path.read_bytes(), existing="/fonts/inter-v20-latin-italic.woff2")
    allura_path = ROOT / "public/fonts/allura-v23-latin-regular.woff2"
    asset("allura", "", allura_path.read_bytes(), existing="/fonts/allura-v23-latin-regular.woff2")
    sources = {}
    for style in ["regular", "bold"]:
        path = ROOT / f"public/fonts/candara-{style}.woff2"
        all_points = set(TTFont(path).getBestCmap())
        sources[f"candara-{style}"] = digest(path.read_bytes())
        # Both faces need combining marks in their unicode-range so a base
        # character and its accents can be shaped in a single font run.
        combining = all_points & set(range(0x300, 0x370))
        for label, points in [("Latin", all_points & LATIN), ("Extended", (all_points - LATIN) | combining)]:
            asset(f"candara{style.title()}{label}", f"candara-{style}-{label.lower()}",
                  subset_bytes(path, points), points)

    fallbacks = []
    arial_paths = {"regular": args.arial_dir / "Arial.ttf", "bold": args.arial_dir / "Arial Bold.ttf",
                   "italic": args.arial_dir / "Arial Italic.ttf"}
    arial = {style: TTFont(path) for style, path in arial_paths.items()}
    local_names = {"regular": ["Arial", "ArialMT"], "bold": ["Arial Bold", "Arial-BoldMT"],
                   "italic": ["Arial Italic", "Arial-ItalicMT"]}

    def fallback(family, weight, style, font, reference):
        fallbacks.append({"family": f"{family} Fallback", "weight": weight, "style": style,
                          "local": local_names[reference], "metrics": metrics(font, arial[reference])})

    for weight in [400, 500, 600, 700]:
        font = instantiateVariableFont(TTFont(inter_source), {"wght": weight}, inplace=True)
        original = TTFont(ROOT / f'public/fonts/inter-v20-latin-{"regular" if weight == 400 else weight}.woff2')
        assert set(font.getBestCmap()) == set(original.getBestCmap()), "Inter character coverage changed"
        for point, name in original.getBestCmap().items():
            before = original["hmtx"].metrics[name][0] / original["head"].unitsPerEm
            after = font["hmtx"].metrics[font.getBestCmap()[point]][0] / font["head"].unitsPerEm
            assert abs(before - after) < 0.002, f"Inter {weight} U+{point:X} advance changed"
        fallback("Inter", weight, "normal", font, "bold" if weight >= 600 else "regular")
    fallback("Inter", 400, "italic", TTFont(italic_path), "italic")
    for style, weight in [("regular", 400), ("bold", 700)]:
        fallback("Candara", weight, "normal", TTFont(ROOT / f"public/fonts/candara-{style}.woff2"), style)
    fallback("Allura", 400, "normal", TTFont(allura_path), "italic")

    css = ["/* Generated by scripts/fonts/generate.py. Keep URLs and metric overrides in sync. */"]
    faces = [("Inter", "400 700", "normal", "inter"), ("Inter", "400", "italic", "interItalic"),
             ("Candara", "400", "normal", "candaraRegularLatin"),
             ("Candara", "400", "normal", "candaraRegularExtended"),
             ("Candara", "700", "normal", "candaraBoldLatin"),
             ("Candara", "700", "normal", "candaraBoldExtended"),
             ("Allura", "400", "normal", "allura")]
    for family, weight, style, key in faces:
        item = assets[key]
        rule = ["@font-face {", f'  font-family: "{family}";',
                f'  src: url("{item["url"]}") format("woff2");',
                f"  font-weight: {weight};", f"  font-style: {style};", "  font-display: swap;"]
        if "unicodeRange" in item:
            rule.append(f'  unicode-range: {item["unicodeRange"]};')
        css.append("\n".join(rule + ["}"]))
    for face in fallbacks:
        local = ", ".join(f'local("{name}")' for name in face["local"])
        css.append("\n".join(["@font-face {", f'  font-family: "{face["family"]}";',
                              f"  src: {local};", f'  font-weight: {face["weight"]};',
                              f'  font-style: {face["style"]};'] +
                             [f"  {key}: {value};" for key, value in face["metrics"].items()] + ["}"]))
    css.append(':root {\n  --font-inter: "Inter", "Inter Fallback";\n'
               '  --font-candara: "Candara", "Candara Fallback";\n'
               '  --font-allura: "Allura", "Allura Fallback";\n}')
    manifest = {"version": 1, "sources": sources, "assets": assets,
                "fallbackSources": {style: digest(path.read_bytes()) for style, path in arial_paths.items()},
                "fallbacks": fallbacks}
    outputs[MANIFEST] = (json.dumps(manifest, indent=2) + "\n").encode()
    outputs[ROOT / "app/fonts.css"] = ("\n\n".join(css) + "\n").encode()
    for path, data in outputs.items():
        if args.check:
            assert path.read_bytes() == data, f"Generated output differs: {path.relative_to(ROOT)}"
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print(f"{'Verified' if args.check else 'Generated'} {len(assets)} font assets with complete Candara coverage.")


if __name__ == "__main__":
    main()
