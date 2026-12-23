import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

// A clean browser context sees only the isolated Worker. Never resolve an
// external host, run a tag, touch the OS clipboard or contact the real site.
export async function verifyReviewClicks(get, snapshots) {
  const origin = 'https://sonshineroofing.com';
  const editorial = snapshots['editorial.json'];
  const destination = new URL(editorial.reviewRedirects.find(rule => rule.sourcePath === '/reviews').destination, origin).href;
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--host-resolver-rules=MAP * ~NOTFOUND', '--disable-background-networking'],
  });
  try {
    const paths = ['/', '/' + editorial.posts[0].slug, '/project/' + snapshots['projects.json'].projects[0].slug];
    const screens = [{ width: 1366, height: 850 }, { width: 390, height: 844 }];
    for (const viewport of screens) for (const path of paths) {
      const page = await browser.newPage({ viewport, isMobile: viewport.width < 600, serviceWorkers: 'block', reducedMotion: 'reduce' });
      page.setDefaultTimeout(10000);
      const reviewRequests = [], intercepted = [];
      await page.addInitScript(() => {
        window.testActions = {};
        Object.defineProperty(navigator, 'share', { value: async ({ url }) => { window.testActions.share = url; } });
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async url => { window.testActions.copy = url; } } });
      });
      // Context routing also intercepts the first request from the footer's new tab.
      await page.context().route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.href === destination) {
          intercepted.push(url.href);
          return route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Intercepted</title>' });
        }
        if (url.origin !== origin || request.method() !== 'GET' || !['document', 'script', 'stylesheet'].includes(request.resourceType())) {
          return route.abort();
        }
        const response = await get(url.pathname + url.search);
        if (url.pathname === '/reviews') reviewRequests.push([url.href, response.status, response.headers.get('location')]);
        const headers = Object.fromEntries(response.headers);
        delete headers['content-encoding'];
        delete headers['content-length'];
        await route.fulfill({ status: response.status, headers, body: Buffer.from(await response.arrayBuffer()) });
      });
      await page.goto(origin + path, { waitUntil: 'networkidle' });
      const scope = path === '/' ? page.locator('footer') : page.locator('section').filter({ has: page.getByRole('button', { name: 'Copy share link' }) }).last();
      if (path !== '/') {
        await page.getByRole('button', { name: 'Share', exact: true }).click();
        await page.getByRole('button', { name: 'Copy share link' }).click();
        const actions = await page.evaluate(() => window.testActions);
        assert.ok(actions.share, 'The hydrated Share action should invoke the isolated share API');
        assert.equal(new URL(actions.share).pathname, path);
        assert.equal(actions.copy, actions.share);
      }
      const link = scope.getByRole('link', { name: 'Leave a Google review', exact: true });
      assert.equal(await link.getAttribute('href'), '/reviews');
      await link.hover();
      assert.deepEqual(reviewRequests, []);
      assert.deepEqual(intercepted, []);
      if (path === '/') {
        const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
        await popup.waitForURL(destination);
        assert.equal(page.url(), origin + '/');
        await popup.close();
      } else {
        await link.click();
        await page.waitForURL(destination);
      }
      assert.deepEqual(reviewRequests, [[origin + '/reviews', 302, destination]]);
      assert.deepEqual(intercepted, [destination]);
      await page.close();
    }
    console.log('Desktop and mobile Chrome passed footer, article and project clicks, no prefetch, isolated Share, Copy and destination interception.');
  } finally {
    await browser.close();
  }
}
