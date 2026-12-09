import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import { twMerge } from 'tailwind-merge';

const source = await readFile('app/globals.css', 'utf8');
const result = await postcss([tailwind({ optimize: false })]).process(source + '\n@source inline("dark:bg-background bg-blue-10 bg-orange-10 font-display shadow-xs outline-hidden text-(--brand-blue) motion-reduce:translate-none btn btn-sm btn-md btn-lg btn-xl btn-inverse btn-press");', { from: 'app/globals.css' });
const rules = [];
result.root.walkRules(rule => rules.push(rule));
function rule(selector) {
  const value = rules.find(node => node.selector === selector);
  assert.ok(value, `Missing generated CSS for ${selector}`);
  return value;
}
function declaration(node, prop) { return node.nodes.find(item => item.type === 'decl' && item.prop === prop)?.value; }
function layer(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === 'atrule' && parent.name === 'layer') return parent.params;
  }
}
const prose = rule('.prose');
// The Typography plugin emits its link colors in utilities. A more specific
// brand selector in base still loses to that later cascade layer.
const proseLinkSelector = '.prose :where(a):not(:where(.not-prose *), [data-button], .btn, .button, [data-ui-link])';
assert.equal(layer(prose), 'utilities', 'Typography prose styles are generated in the utilities layer');
for (const [selector, color] of [
  [proseLinkSelector, 'var(--brand-blue)'],
  [`${proseLinkSelector}:hover`, 'var(--link-hover)'],
]) {
  const linkRules = rules.filter(node => node.selector === selector);
  assert.equal(linkRules.length, 1, `Expected one scoped prose link rule for ${selector}`);
  const link = linkRules[0];
  assert.equal(layer(link), 'utilities', 'Prose link colors must share the Typography utilities layer');
  assert.equal(declaration(link, 'color'), color, 'Prose links retain their brand color tokens');
  assert.ok(!link.nodes.some(node => node.type === 'decl' && node.important), 'Prose link colors must not require !important');
}
// Standard actions can grow with their labels; focus and press feedback remain
// available without imposing motion on users who have reduced motion enabled.
const button = rule('.btn');
assert.equal(declaration(button, 'white-space'), 'normal');
assert.match(button.toString(), /&:focus-visible/);
assert.match(button.toString(), /outline-width: 3px/);
const reducedButton = button.nodes.find(node => node.type === 'atrule' && node.params === '(prefers-reduced-motion: reduce)');
assert.ok(reducedButton, 'Buttons retain their reduced-motion override');
assert.equal(declaration(reducedButton, 'transition'), 'none');
for (const size of ['sm', 'md', 'lg', 'xl']) {
  const sizeRule = rule(`.btn-${size}`);
  assert.ok(declaration(sizeRule, 'min-height'), `${size} buttons have a minimum target size`);
  assert.equal(declaration(sizeRule, 'height'), undefined, `${size} buttons must grow when labels wrap`);
  assert.equal(declaration(sizeRule, 'border-radius'), undefined, `${size} buttons use the shared radius`);
}
assert.equal(declaration(rule('.btn-lg'), 'padding-inline'), 'calc(var(--spacing) * 6)', 'Large button links retain their full horizontal hit area');
assert.equal(declaration(rule('.btn-lg'), 'padding-block'), 'calc(var(--spacing) * 2.5)', 'Large button links retain their vertical padding');
assert.doesNotMatch(source, /@utility btn-(?:xs|hero)\s*\{/);
assert.match(rule('.btn-inverse').toString(), /outline-color: var\(--color-white\)/);
const pressRules = rules.filter(node => node.selector.startsWith('.btn-press'));
let pressScales = 0;
for (const press of pressRules) {
  assert.doesNotMatch(press.selector, /:hover/, 'Press feedback must not add hover zoom');
  press.walkDecls('scale', node => {
    pressScales += 1;
    let motionSafe = false;
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (parent.type === 'atrule' && parent.params === '(prefers-reduced-motion: no-preference)') motionSafe = true;
    }
    assert.ok(motionSafe, 'Button press scaling respects reduced motion');
  });
}
assert.ok(pressScales, 'Optional press feedback is generated');
const radiusValues = [];
result.root.walkDecls('--radius', node => radiusValues.push(node.value));
assert.deepEqual(radiusValues, ['0.5rem'], 'Shared corner styles have one effective radius value');
assert.ok(!rules.some(node => node.selector === '.card:hover'), 'Static legacy card wrappers must not gain hover elevation');
const stripeRules = rules.filter(node => node.selector.includes('stripe-slide'));
assert.equal(stripeRules.length, 2, 'Header motion is limited to interactive-card hover and focus');
for (const stripe of stripeRules) {
  assert.match(stripe.toString(), /group\\\/interactive-card/, 'Header motion cannot respond to an unrelated group');
  let motionSafe = false;
  for (let parent = stripe.parent; parent; parent = parent.parent) {
    if (parent.type === 'atrule' && parent.name === 'media' && parent.params === '(prefers-reduced-motion: no-preference)') motionSafe = true;
  }
  assert.ok(motionSafe, 'Header motion respects reduced-motion settings');
}
const paragraph = prose.nodes.find(node => node.type === 'rule' && node.selector.startsWith(':where(p)'));
assert.equal(declaration(paragraph, 'font-size'), '1.2rem');
assert.equal(declaration(paragraph, 'line-height'), '1.85rem');
assert.match(rule('.dark\\:bg-background:is(.dark *)').toString(), /hsl\(var\(--background\)\)/);
assert.match(rule('.outline-hidden').toString(), /forced-colors: active/);
assert.match(rule('.shadow-xs').toString(), /0 1px 2px/);
assert.equal(declaration(rule('.text-\\(--brand-blue\\)'), 'color'), 'var(--brand-blue)');
assert.match(rule('.font-display').toString(), /--font-candara/);
rule('.bg-blue-10'); rule('.bg-orange-10');
assert.equal(twMerge('shadow-xs shadow-lg'), 'shadow-lg');
assert.equal(twMerge('text-(--brand-blue) text-white'), 'text-white');
assert.equal(twMerge('motion-reduce:translate-y-1 motion-reduce:translate-y-2'), 'motion-reduce:translate-y-2');
console.log('Verified generated v4 theme, prose typography/link layers and colors, button sizing/focus/motion, focus fallback and class merging.');
