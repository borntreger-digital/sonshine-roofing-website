import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Parser } from 'htmlparser2';
import postcss from 'postcss';
import fontkitModule from 'next/dist/compiled/@next/font/dist/fontkit/index.js';

const fontFromBuffer = fontkitModule.default || fontkitModule;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const manifestAt = root => JSON.parse(readFileSync(resolve(root, 'lib/ui/font-assets.json'), 'utf8'));
const codepoints = font => font.characterSet.filter(point => font.glyphForCodePoint(point).id !== 0);

function unicodePoints(range) {
  return range.split(',').flatMap(part => {
    const [first, last = first] = part.trim().slice(2).split('-').map(value => parseInt(value, 16));
    return Array.from({ length: last - first + 1 }, (_, index) => first + index);
  });
}

export function verifyFontSources(root = process.cwd()) {
  const manifest = manifestAt(root);
  const fonts = {};
  const css = postcss.parse(readFileSync(resolve(root, 'app/fonts.css'), 'utf8'));
  const faces = [];
  css.walkAtRules('font-face', face => {
    faces.push(Object.fromEntries(face.nodes.map(node => [node.prop, node.value])));
  });
  for (const [key, asset] of Object.entries(manifest.assets)) {
    const bytes = readFileSync(resolve(root, 'public' + asset.url));
    assert.equal(hash(bytes), asset.sha256, `${key}: immutable asset hash`);
    assert.equal(bytes.length, asset.bytes, `${key}: recorded byte size`);
    assert.equal(bytes.toString('ascii', 0, 4), 'wOF2');
    const face = faces.find(item => item.src.includes(asset.url));
    assert.ok(face, `${key}: matching CSS URL`);
    assert.equal(face['font-display'], 'swap');
    fonts[key] = fontFromBuffer(bytes);
    if (asset.unicodeRange) {
      assert.equal(face['unicode-range'], asset.unicodeRange);
      assert.deepEqual(unicodePoints(asset.unicodeRange), codepoints(fonts[key]).sort((a, b) => a - b));
    }
  }
  assert.equal(fonts.inter.variationAxes.wght.min, 100);
  assert.equal(fonts.inter.variationAxes.wght.max, 900);
  for (const weight of [400, 500, 600, 700]) {
    const name = weight === 400 ? 'regular' : weight;
    const original = fontFromBuffer(readFileSync(resolve(root, `public/fonts/inter-v20-latin-${name}.woff2`)));
    assert.deepEqual(codepoints(fonts.inter), codepoints(original), `Inter ${weight}: character coverage`);
  }
  for (const style of ['regular', 'bold']) {
    const bytes = readFileSync(resolve(root, `public/fonts/candara-${style}.woff2`));
    assert.equal(hash(bytes), manifest.sources[`candara-${style}`]);
    const original = fontFromBuffer(bytes);
    const key = style === 'regular' ? 'Regular' : 'Bold';
    const latin = fonts[`candara${key}Latin`], extended = fonts[`candara${key}Extended`];
    const latinPoints = new Set(codepoints(latin)), extendedPoints = new Set(codepoints(extended));
    const overlap = [...latinPoints].filter(point => extendedPoints.has(point));
    const combiningMarks = codepoints(original).filter(point => point >= 0x300 && point <= 0x36f);
    assert.deepEqual(overlap.sort((a, b) => a - b), combiningMarks.sort((a, b) => a - b),
      'Every original combining mark must be shared so accented clusters shape within either font');
    assert.deepEqual([...new Set([...latinPoints, ...extendedPoints])].sort((a, b) => a - b), codepoints(original).sort((a, b) => a - b));
    for (const point of codepoints(original)) {
      const before = original.glyphForCodePoint(point);
      for (const face of [latin, extended].filter(face => face.glyphForCodePoint(point).id !== 0)) {
        const after = face.glyphForCodePoint(point);
        assert.equal(after.advanceWidth, before.advanceWidth, `Candara ${style}: character advance`);
        assert.equal(after.path.toSVG(), before.path.toSVG(), `Candara ${style}: character outline`);
      }
    }
    for (const [face, samples] of [[latin, ['cafe\u0301', 'Zoë', 'office', 'affinity', 'ffi', 'ffl']],
      [extended, ['α\u0301', 'β\u0308', 'Ж\u0306']]]) {
      for (const sample of samples) {
        const before = original.layout(sample), after = face.layout(sample);
        assert.deepEqual(after.positions, before.positions, `Candara ${style}: shaped positions for ${sample}`);
        assert.deepEqual(after.glyphs.map(glyph => glyph.path.toSVG()), before.glyphs.map(glyph => glyph.path.toSVG()),
          `Candara ${style}: shaped outlines for ${sample}`);
      }
    }
  }
  assert.equal(faces.filter(face => face.src.startsWith('local(')).length, 8, 'Measured fallback faces');
  return { assets: Object.keys(fonts).length, candaraCharactersPerWeight: new Set([
    ...codepoints(fonts.candaraRegularLatin), ...codepoints(fonts.candaraRegularExtended),
  ]).size };
}

/** Validate each final response so font hints cannot leak between routes. */
export function verifyFontHtml(html, route, root = process.cwd()) {
  const { assets } = manifestAt(root);
  const links = [];
  const parser = new Parser({ onopentag(name, attributes) {
    if (name === 'link' && attributes.rel === 'preload' && attributes.as === 'font') links.push(attributes);
  } });
  parser.end(html);
  const expected = [assets.inter.url, assets.candaraBoldLatin.url, assets.candaraRegularLatin.url];
  assert.deepEqual(links.map(link => link.href).sort(), expected.sort(), `${route}: exact font preload set`);
  for (const link of links) {
    assert.equal(link.type, 'font/woff2', route);
    assert.ok(['', 'anonymous'].includes(link.crossorigin), `${route}: anonymous font preload`);
    assert.equal(link.media, link.href === assets.candaraRegularLatin.url ? '(min-width: 1024px)' : undefined,
      `${route}: only desktop navigation needs the regular Candara preload`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  console.log('Font verification passed:', verifyFontSources());
}
