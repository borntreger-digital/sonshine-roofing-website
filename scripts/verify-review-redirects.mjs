import { checkReviewText, checkReviewHtml } from './lib/review-links.mjs';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { fetchDirectusRedirects } from '../lib/content/directus-redirects.mjs';
import { publishedReviewRows, reviewRedirectFixture } from './fixtures/review-redirects.mjs';

const env = { DIRECTUS_URL: 'https://cms.example.test', DIRECTUS_CLIENT_SLUG: 'sonshine-roofing', DIRECTUS_TOKEN: 'synthetic' };
const capture = rows => fetchDirectusRedirects(env, async input => {
  const filter = JSON.parse(new URL(input).searchParams.get('filter'));
  assert.equal(filter.status._eq, 'published');
  assert.equal(filter.client.slug._eq, env.DIRECTUS_CLIENT_SLUG);
  return Response.json({ data: rows, meta: { filter_count: rows.length } });
});
const [write, retired] = publishedReviewRows();
const ordinary = { ...write, id: 'ordinary', source_path: '/other', destination_url: '/blog', preserve_query: true };
const snapshot = await capture([write, retired, ordinary]);
assert.deepEqual(snapshot.reviewRedirects, reviewRedirectFixture());
assert.deepEqual(snapshot.redirects, [{ source: '/other', destination: '/blog', statusCode: 302 }]);
assert.deepEqual(snapshot.legacyMediaRedirects, []);
for (const rows of [
  [], [write], [retired], [write, retired, { ...write, id: 'dup' }],
  [write, retired, { ...ordinary, source_path: '/:slug' }],
  [write, retired, { ...ordinary, source_path: '/REVIEWS' }],
  [write, retired, { ...ordinary, source_path: '/reviews/*' }],
  [write, retired, { ...ordinary, source_path: '/contact-us', destination_url: '/reviews' }],
  [write, retired, { ...ordinary, preserve_query: false }],
  [write, { ...retired, destination_url: write.destination_url }],
  [{ ...write, status_code: 301 }, retired], [write, { ...retired, status_code: 302 }],
  ...[true, null, undefined, 0, 'false'].map(preserve_query => [{ ...write, preserve_query }, retired]),
  [{ ...write, status: 'draft' }, retired], [write, { ...retired, client: { slug: 'other' } }],
  ...['/reviews/', '/reviews/*', '/reviews?rating=5'].map(source_path => [{ ...write, source_path }, retired]),
  ...['/reviews', '/tell-us-why', '/contact-us?rating=2', '//g.page/r/a/review', 'http://g.page/r/a/review',
    'https://g.page.example.test/r/a/review', 'https://other@g.page/r/a/review', 'https://g.page/r/a/review?rating=5',
    'https://g.page/r/a/review#x', 'https://g.page/r/../r/a/review', 'https://g.page/profile',
    'javascript:void(0)'].map(destination_url => [{ ...write, destination_url }, retired]),
]) await assert.rejects(capture(rows));
const fallback = await capture([{ ...write, destination_url: '/contact-us' }, retired]);

// Exercise the real proxy with only its sealed bundle and canonical origin substituted.
const require = createRequire(import.meta.url);
const origin = 'https://sonshineroofing.com';
const source = ts.transpileModule(readFileSync('proxy.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
function proxyFor(editorial) {
  const exports = {};
  new Function('require', 'exports', source)(id => {
    if (id.endsWith('deployment-snapshot.mjs')) return { deploymentBundle: () => ({ snapshots: { 'editorial.json': editorial } }) };
    if (id.endsWith('seo/site')) return { SITE_ORIGIN: origin };
    return require(id.startsWith('./') ? '../' + id.slice(2) : id);
  }, exports);
  return (url, method) => exports.proxy({ url, nextUrl: new URL(url), method });
}
const proxy = proxyFor(snapshot);
for (const { sourcePath, statusCode, destination } of snapshot.reviewRedirects) {
  for (const host of ['sonshineroofing.com', 'www.sonshineroofing.com']) for (const slash of ['', '/']) {
    for (const query of ['', '?utm_source=web&destination=https://example.test', ...[1, 2, 3, 4, 5].map(n => '?rating=' + n)]) {
      const url = `https://${host}${sourcePath}${slash}${query}`;
      for (const method of ['GET', 'HEAD']) {
        const res = proxy(url, method);
        assert.equal(res.status, statusCode);
        assert.equal(res.headers.get('location'), new URL(destination, origin).href);
        if (statusCode === 302) assert.equal(res.headers.get('cache-control'), 'no-store');
      }
      assert.equal(proxy(url, 'POST').status, 405);
      assert.equal(proxy(url, 'POST').headers.get('location'), null);
    }
  }
}
assert.equal(proxyFor(fallback)(origin + '/reviews?rating=1', 'GET').headers.get('location'), origin + '/contact-us');
assert.equal(proxy(origin + '/reviews/other', 'GET').headers.get('location'), null);
for (const path of globSync('{app,components,lib,public}/**/*.{ts,tsx,mjs,js,json,html,svg,txt,xml}')) {
  checkReviewText(readFileSync(path, 'utf8'), path);
}
for (const url of ['https://g.page/r/stale/review', 'https://g.page/old/review', 'https://search.google.com/local/writereview?placeid=old']) {
  for (const text of [url, encodeURIComponent(encodeURIComponent(url)), url.replaceAll('/', '\\/')]) {
    assert.throws(() => checkReviewText(text, 'stale'), /writing URL/);
  }
}
const contributor = '<a href="https://www.google.com/maps/contrib/123/reviews">Review source</a>';
checkReviewHtml(contributor + '<a href="/reviews">Leave a Google review</a>', '/', new Set());
assert.throws(() => checkReviewHtml('<a href="https://example.test/">Leave a Google review</a>', '/', new Set()), /destination/);
console.log('Review rules verified across the scoped adapter, snapshot and proxy.');
