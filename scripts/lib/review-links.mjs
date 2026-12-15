import assert from 'node:assert/strict';
import { DomUtils, parseDocument } from 'htmlparser2';

const site = 'https://sonshineroofing.com';

// Scan all text, including serialized metadata, scripts and encoded destinations.
// A contributor's Google Maps /reviews page is a source, not a write link.
export function checkReviewText(text, label) {
  let normalized = text;
  for (let i = 0; i < 3; i++) {
    const next = normalized
      .replace(/(?:%|\\x)([\da-f]{2})|\\u([\da-f]{4})/gi, (_, hex, unicode) => String.fromCharCode(parseInt(hex ?? unicode, 16)))
      .replaceAll('\\/', '/');
    if (next === normalized) break;
    normalized = next;
  }
  const writeUrl = /(?:g\.page\/(?:r\/)?[^/\s"'<>?#]+\/review\b|google\.[a-z.]+\/(?:local\/|maps\/)?(?:write_?review|review\/write)\b|[?&]action=writereview\b)/i;
  assert.ok(!writeUrl.test(normalized), 'Direct Google writing URL in ' + label);
  assert.ok(!/feedback_submitted|ReviewsCatcher|TellUsWhyForm|\/tell-us-why\?rating=/i.test(normalized), 'Retired prompt in ' + label);
}

export function checkReviewSnapshot(snapshots) {
  const editorial = snapshots['editorial.json'];
  for (const [key, value] of Object.entries(snapshots)) {
    // Only this private field may hold the destination.
    checkReviewText(JSON.stringify(value === editorial ? { ...value, reviewRedirects: undefined } : value), key);
  }
  for (const { sourcePath } of editorial.reviewRedirects) {
    assert.ok(!editorial.redirects.some(row => row.source === sourcePath));
    assert.ok(![...editorial.websitePages, ...editorial.routeOwners].some(row => row.path === sourcePath));
  }
  return new Set([
    ...editorial.posts.map(post => '/' + post.slug),
    ...snapshots['projects.json'].projects.map(project => '/project/' + project.slug),
  ]);
}

export function checkReviewHtml(html, path, detailPages) {
  checkReviewText(html, path);
  const doc = parseDocument(html);
  const anchors = DomUtils.findAll(node => node.name === 'a' && !!node.attribs.href, doc.children);
  let invitations = 0;
  for (const node of anchors) {
    const href = node.attribs.href;
    const label = DomUtils.textContent(node).trim().replace(/\s+/g, ' ');
    checkReviewText(href, path);
    const url = URL.parse(href, site + path);
    const own = url && ['sonshineroofing.com', 'www.sonshineroofing.com'].includes(url.hostname);
    const reviewPath = own && /^\/reviews\/?$/i.test(url.pathname);
    if (own) assert.ok(!/^\/tell-us-why\/?$/i.test(url.pathname), 'Retired link on ' + path);
    if (!reviewPath && !/\b(?:write|leave) (?:a )?(?:google )?review\b/i.test(label)) continue;
    assert.ok(href === '/reviews' || href === site + '/reviews', 'Wrong invitation destination on ' + path);
    assert.equal(label, 'Leave a Google review', 'Reading link or stale invitation on ' + path);
    invitations++;
  }
  const expected = path.startsWith('/landing/') || ['/truck-for-sale', '/404'].includes(path) ? 0 : detailPages.has(path) ? 2 : 1;
  assert.equal(invitations, expected, 'Review invitations on ' + path);
}

// Use manual redirects only. Never visit the destination or send a live form.
export async function checkReviewResponses(get, rules, origin = site) {
  for (const { sourcePath, statusCode, destination } of rules) {
    for (const method of ['GET', 'HEAD']) {
      const response = await get(sourcePath + '?rating=2&utm_source=check&destination=ignored', { method });
      assert.equal(response.status, statusCode, method + ' ' + sourcePath);
      assert.equal(response.headers.get('location'), new URL(destination, origin).href);
      if (sourcePath === '/reviews') assert.match(response.headers.get('cache-control') ?? '', /\bno-store\b/i);
      await response.arrayBuffer();
    }
  }
}
