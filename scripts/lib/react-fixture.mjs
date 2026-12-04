import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

// Real React state/events with explicit mocks at external application seams.
export function createReactFixture(mocks = {}) {
  const dom = new JSDOM('<div id="root"></div>', {
    url: 'https://example.test/', pretendToBeVisual: true,
  });
  for (const key of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Event', 'MouseEvent', 'KeyboardEvent', 'Node', 'Element']) {
    globalThis[key] = dom.window[key];
  }
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.getComputedStyle = dom.window.getComputedStyle.bind(dom.window);
  HTMLElement.prototype.scrollIntoView = () => {};
  globalThis.fetch = () => { throw new Error('Unexpected network request in a React fixture'); };
  window.fetch = globalThis.fetch;
  const React = require('react');
  const { act } = React;
  const { createRoot } = require('react-dom/client');
  const cache = new Map();
  function load(filename) {
    filename = resolve(root, filename);
    if (cache.has(filename)) return cache.get(filename).exports;
    const mod = { exports: {} };
    cache.set(filename, mod);
    if (filename.endsWith('.module.css')) {
      // DOM fixtures exercise component state; compiled CSS is verified separately.
      assert.ok(existsSync(filename), `Missing fixture stylesheet ${filename}`);
      mod.exports = {
        __esModule: true,
        default: new Proxy({}, { get: (_target, key) => typeof key === 'string' ? key : undefined }),
      };
      return mod.exports;
    }
    const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
      fileName: filename,
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    function localRequire(id) {
      if (Object.hasOwn(mocks, id)) return mocks[id];
      if (id.startsWith('@/') || id.startsWith('.')) {
        const base = id.startsWith('@/') ? resolve(root, id.slice(2)) : resolve(dirname(filename), id);
        const target = [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`].find(existsSync);
        assert.ok(target, `Missing fixture import ${id}`);
        return load(target);
      }
      return require(id);
    }
    new Function('require', 'module', 'exports', code)(localRequire, mod, mod.exports);
    return mod.exports;
  }
  let mounted;
  async function clean() {
    if (mounted) await act(async () => mounted.unmount());
    mounted = null;
    document.body.innerHTML = '<div id="root"></div>';
  }
  async function render(component, props = {}) {
    await act(async () => mounted.render(React.createElement(component, props)));
  }
  async function mount(component, props = {}) {
    await clean();
    mounted = createRoot(document.getElementById('root'));
    await render(component, props);
  }
  async function click(node) {
    assert.ok(node, 'Expected a clickable control');
    await act(async () => node.click());
  }
  async function close() {
    await clean();
    dom.window.close();
  }
  return { React, act, load, mount, render, click, clean, close };
}
