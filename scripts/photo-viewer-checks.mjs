import assert from 'node:assert/strict';

/** Behavioral fixtures run by verify:react-readiness; all content is synthetic. */
export async function runPhotoViewerChecks({
  React,
  act,
  load,
  mount,
  clean,
  render,
  setPathname,
  dom,
}) {
  const Inline = load('components/media/photo-viewer/InlinePhotoGallery.tsx').default;
  const Gallery = load('components/dynamic-content/project/ProjectGallery.tsx').default;
  const Offer = load('components/lead-capture/special-offer/SpecialOfferPopup.tsx').default;
  const props = {
    rootSelector: '#article-root',
    contentKey: 'fixture-v1',
    contextLabel: 'Fixture article',
    assetOrigin: 'https://cms.test',
  };
  const assetId = '00000000-0000-0000-0000-000000000001';
  const articleHtml = `
    <p><img id="plain" src="https://images.test/roof.webp" alt="First roof" loading="lazy"></p>
    <figure><img id="duplicate" src="https://images.test/roof.webp" alt="Repeated roof"><figcaption>Article-only credit.</figcaption></figure>
    <p><a id="file" href="https://images.test/full.jpg?quality=95" aria-label="Original label" class="original-link"><img src="https://images.test/thumb.jpg" alt="Full photo"></a></p>
    <a id="cms" href="https://cms.test/assets/${assetId}?width=2000"><img src="https://cms.test/assets/${assetId}?width=400" alt="CMS photo"></a>
    <a id="relative-cms" href="/assets/${assetId}"><img src="https://cms.test/assets/${assetId}?width=200" alt="Relative CMS photo"></a>
    <img id="animation" src="https://images.test/process.gif" alt="Roof process">
    <a id="page-link" href="/roof-repair"><img src="/page.jpg" alt="Visit roof repair"></a>
    <a id="download" href="/download.jpg" download><img src="/download.jpg" alt="Download"></a>
    <a id="hash" href="#article-root"><img src="/hash.jpg" alt="Jump"></a>
    <a id="mixed" href="/mixed.jpg"><img src="/mixed-thumb.jpg" alt="Mixed">Read details</a>
    <a id="multiple" href="/multiple.jpg"><img src="/a.jpg" alt="A"><img src="/b.jpg" alt="B"></a>
    <a id="unknown" href="/extensionless"><img src="/thumb.jpg" alt="Unknown page"></a>
    <a id="foreign-cms" href="https://other.test/assets/${assetId}"><img src="/thumb.jpg" alt="Not the approved CMS"></a>
    <img id="missing" alt="Missing source"><img id="invalid" src="file:///invalid.png" alt="Invalid scheme">
  `;
  const originalArticle = document.createElement('article');
  originalArticle.innerHTML = articleHtml;
  const dialog = () => document.querySelector('[data-photo-viewer]');
  const image = () => dialog()?.querySelector('img');
  const control = (label) => dialog()?.querySelector(`button[aria-label="${label}"]`);
  const counter = () => dialog()?.querySelector('[aria-live="polite"]')?.textContent.trim();
  const click = async (node) => {
    assert.ok(node);
    await act(async () =>
      node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
    );
  };
  const key = async (key, options = {}) =>
    act(async () =>
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }),
      ),
    );
  const setup = async (html, extraProps = {}) => {
    await mount(() => null);
    document.body.insertAdjacentHTML(
      'beforeend',
      `<header><img id="featured" src="https://images.test/roof.webp" alt="Featured"><img id="page-icon" src="/icon.png" alt="Icon"></header><article id="article-root">${html}</article><aside><img id="sidebar" src="/side.jpg" alt="Sidebar"></aside>`,
    );
    await render(React.StrictMode, {
      children: React.createElement(Inline, { ...props, ...extraProps }),
    });
  };
  setPathname('/fixture-post');
  dom.reconfigure({ url: 'https://example.test/fixture-post' });
  await setup(articleHtml);
  assert.equal(
    document.querySelectorAll('[data-inline-photo-trigger]').length,
    6,
    'Only eligible imported article images receive triggers, once under StrictMode',
  );
  for (const id of [
    'featured',
    'page-icon',
    'sidebar',
    'page-link',
    'download',
    'hash',
    'mixed',
    'multiple',
    'unknown',
    'foreign-cms',
    'missing',
    'invalid',
  ]) {
    assert.equal(
      document.getElementById(id).closest('[data-inline-photo-trigger]'),
      null,
      `${id} stays outside the gallery`,
    );
  }
  const trigger = document.getElementById('plain').closest('button');
  const priorScrollTo = window.scrollTo;
  const scrolls = [];
  window.scrollTo = (value) => scrolls.push(value);
  document.body.style.setProperty('overflow', 'clip', 'important');
  document.body.style.paddingRight = '7px';
  document.querySelector('aside').inert = true;
  Object.defineProperty(document.getElementById('plain'), 'currentSrc', {
    configurable: true,
    value: 'https://images.test/lazy-full.webp',
  });
  await click(trigger);
  assert.equal(counter(), 'Image 1 of 6');
  assert.equal(
    image().src,
    'https://images.test/lazy-full.webp',
    'Source selection refreshes at activation',
  );
  assert.equal(image().alt, 'First roof');
  assert.equal(image().style.objectFit, 'contain');
  assert.equal(document.activeElement, control('Close image viewer'));
  assert.equal(document.getElementById('article-root').inert, true);
  assert.equal(dialog().textContent.includes('Article-only credit.'), false, 'No modal caption');
  assert.equal(document.querySelector('figcaption').textContent, 'Article-only credit.');

  const oldRects = HTMLElement.prototype.getClientRects;
  HTMLElement.prototype.getClientRects = function () {
    return getComputedStyle(this).display === 'none' ? [] : [{}];
  };
  await key('Tab', { shiftKey: true });
  assert.equal(document.activeElement, control('Next image'));
  await key('Tab');
  assert.equal(document.activeElement, control('Close image viewer'));
  await key('ArrowRight', { ctrlKey: true });
  assert.equal(counter(), 'Image 1 of 6', 'Modified arrow keys remain native');
  await key('ArrowLeft');
  assert.equal(counter(), 'Image 6 of 6', 'Previous wraps to the last article image');
  assert.match(image().src, /process\.gif$/);
  await click(control('Next image'));
  assert.equal(counter(), 'Image 1 of 6');
  assert.equal(document.activeElement, control('Next image'), 'Navigation does not reset focus');
  await key('ArrowRight');
  assert.equal(counter(), 'Image 2 of 6', 'Repeated URLs occupy independent positions');
  assert.equal(image().alt, 'Repeated roof');
  await click(control('Next image'));
  assert.equal(image().src, 'https://images.test/full.jpg?quality=95');
  await click(control('Next image'));
  assert.equal(image().src, `https://cms.test/assets/${assetId}?width=2000`);
  await click(control('Next image'));
  assert.equal(image().src, `https://cms.test/assets/${assetId}`);

  await act(async () => image().dispatchEvent(new Event('error')));
  assert.match(dialog().textContent, /Image couldn’t load/);
  const failedImage = image();
  await click(
    [...dialog().querySelectorAll('button')].find((node) => node.textContent === 'Retry image'),
  );
  assert.notEqual(image(), failedImage, 'Retry remounts the failed request');
  assert.equal(document.activeElement, control('Close image viewer'));
  await act(async () => image().dispatchEvent(new Event('load')));
  assert.doesNotMatch(dialog().textContent, /Loading image|couldn’t load/);

  // Swipe, multi-touch cancellation, and zoom use the same project gesture hook.
  const stage = dialog().querySelector('.stage');
  stage.setPointerCapture = () => {};
  const pointer = async (type, x, options = {}) =>
    act(async () =>
      stage.dispatchEvent(
        new window.PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType: 'touch',
          isPrimary: true,
          clientX: x,
          clientY: 50,
          ...options,
        }),
      ),
    );
  await pointer('pointerdown', 200);
  await pointer('pointerup', 100);
  assert.equal(counter(), 'Image 6 of 6');
  await pointer('pointerdown', 200);
  await pointer('pointermove', 195, { clientY: 130 });
  await pointer('pointerup', 100, { clientY: 135 });
  assert.equal(counter(), 'Image 6 of 6', 'Vertical scrolling is not a swipe');
  await pointer('pointerdown', 200);
  await pointer('pointerdown', 180, { pointerId: 2, isPrimary: false });
  await pointer('pointerup', 100);
  await pointer('pointerup', 80, { pointerId: 2, isPrimary: false });
  assert.equal(counter(), 'Image 6 of 6', 'Pinch contacts cancel navigation');
  const previousViewport = window.visualViewport;
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: { scale: 2, addEventListener() {}, removeEventListener() {} },
  });
  await pointer('pointerdown', 200);
  await pointer('pointerup', 100);
  assert.equal(counter(), 'Image 6 of 6', 'Zoomed panning does not navigate');
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: previousViewport });

  const lateBackground = document.createElement('div');
  await act(async () => document.body.appendChild(lateBackground));
  assert.equal(lateBackground.inert, true);
  await key('Escape');
  assert.equal(dialog(), null);
  assert.equal(
    document.activeElement,
    trigger,
    'Pointer opener is restored even without browser click focus',
  );
  assert.equal(document.body.style.getPropertyValue('overflow'), 'clip');
  assert.equal(document.body.style.getPropertyPriority('overflow'), 'important');
  assert.equal(document.body.style.paddingRight, '7px');
  assert.equal(
    document.querySelector('aside').inert,
    true,
    'Pre-existing inert state is preserved',
  );
  assert.notEqual(lateBackground.inert, true);
  assert.ok(scrolls.length > 0);
  HTMLElement.prototype.getClientRects = oldRects;
  document.body.removeAttribute('style');

  // Observe cancellation after the adapter but prevent jsdom's actual navigation.
  const navigationPrevented = async (target, options = {}) => {
    let prevented;
    target.addEventListener(
      'click',
      (event) => {
        prevented = event.defaultPrevented;
        event.preventDefault();
      },
      { once: true },
    );
    await act(async () =>
      target.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, ...options }),
      ),
    );
    return prevented;
  };
  for (const id of [
    'page-link',
    'download',
    'hash',
    'mixed',
    'multiple',
    'unknown',
    'foreign-cms',
  ]) {
    assert.equal(
      await navigationPrevented(document.getElementById(id)),
      false,
      `${id} retains normal navigation`,
    );
    assert.equal(dialog(), null);
  }
  for (const modifier of [
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { button: 1 },
  ]) {
    assert.equal(await navigationPrevented(document.getElementById('file'), modifier), false);
    assert.equal(dialog(), null);
  }
  await act(async () =>
    document
      .getElementById('file')
      .dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })),
  );
  assert.equal(counter(), 'Image 3 of 6', 'Space activates enhanced image anchors');
  await key('Escape');

  await click(document.getElementById('duplicate').closest('button'));
  assert.equal(counter(), 'Image 2 of 6', 'Click selects the exact repeated occurrence');
  scrolls.length = 0;
  dom.reconfigure({ url: 'https://example.test/next-post' });
  setPathname('/next-post');
  await render(React.StrictMode, { children: React.createElement(Inline, props) });
  assert.equal(dialog(), null, 'Route changes close the viewer');
  assert.equal(scrolls.length, 0, 'Previous page scroll is not restored over the next route');
  assert.notEqual(document.getElementById('article-root').inert, true);
  await click(document.getElementById('plain').closest('button'));
  await render(React.StrictMode, {
    children: React.createElement(Inline, { ...props, contentKey: 'fixture-v2' }),
  });
  assert.equal(dialog(), null, 'Changed article identity closes stale selection');
  await render(() => null);
  assert.equal(
    document.getElementById('article-root').innerHTML,
    originalArticle.innerHTML,
    'Cleanup restores imported markup, captions, and anchor attributes exactly',
  );
  window.scrollTo = priorScrollTo;
  await clean();

  await setup('<p>No article photos</p>');
  assert.equal(document.querySelectorAll('[data-inline-photo-trigger]').length, 0);
  await setup('<img src="/only.svg" alt="Single drawing">');
  await click(document.querySelector('[data-inline-photo-trigger]'));
  assert.equal(counter(), 'Image 1 of 1');
  assert.equal(control('Next image'), null);
  assert.doesNotMatch(dialog().textContent, /Swipe to browse/);
  await key('ArrowRight');
  assert.equal(counter(), 'Image 1 of 1');
  const backdrop = dialog().querySelector('.backdrop');
  for (const type of ['pointerdown', 'pointerup'])
    await act(async () =>
      backdrop.dispatchEvent(
        new window.PointerEvent(type, {
          bubbles: true,
          pointerType: 'mouse',
          pointerId: 1,
          isPrimary: true,
          button: 0,
        }),
      ),
    );
  assert.equal(dialog(), null, 'A deliberate backdrop tap closes');
  await clean();

  const media = {
    url: '/managed.jpg',
    description: 'Synthetic image metadata',
    type: 'image/jpeg',
    width: 1600,
    height: 900,
    focalPoint: { x: 300, y: 200 },
  };
  const galleryProps = {
    projectTitle: 'Synthetic project',
    images: [{ url: media.url, altText: 'Image fallback', staticMedia: media }],
  };
  await mount(Gallery, galleryProps);
  assert.match(document.querySelector('section').className, /bg-white/);
  await click(document.querySelector('button'));
  assert.equal(image().alt, media.description, 'Managed static-media metadata survives extraction');
  assert.equal(image().style.objectFit, 'contain');
  await render(Gallery, {
    ...galleryProps,
    images: [{ url: '/replacement.jpg', altText: 'Replacement' }],
  });
  assert.equal(dialog(), null, 'Removing the active occurrence closes safely');
  await render(Gallery, galleryProps);
  await click(document.querySelector('button'));
  await render(Gallery, { ...galleryProps, images: [] });
  assert.equal(dialog(), null);
  await render(Gallery, galleryProps);
  assert.equal(dialog(), null, 'An emptied gallery cannot resurrect its old selection');
  await render(Gallery, { ...galleryProps, appearance: 'flat' });
  assert.equal(document.querySelector('section').className, 'min-w-0');
  await clean();

  // The auto-offer is allowed to open only after the viewer has cleaned up.
  setPathname('/fixture-post');
  dom.reconfigure({ url: 'https://example.test/fixture-post' });
  await setup('<img src="/offer-test.jpg" alt="Offer test">');
  const offer = {
    slug: 'synthetic-offer',
    title: 'Synthetic offer',
    href: '/special-offers/synthetic',
    eyebrow: 'Synthetic',
    introduction: 'Fixture copy',
    discount: null,
    expirationLabel: null,
    legalDisclaimer: null,
    featuredImage: null,
  };
  const Fixture = () =>
    React.createElement(
      React.Fragment,
      null,
      React.createElement(Inline, props),
      React.createElement(Offer, { offer }),
    );
  await render(Fixture);
  await click(document.querySelector('[data-inline-photo-trigger]'));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 360)));
  assert.equal(document.querySelectorAll('[aria-modal="true"]').length, 1);
  assert.ok(dialog(), 'Timed offer waits while a photo modal owns focus');
  await key('Escape');
  await act(async () => new Promise((resolve) => setTimeout(resolve, 25)));
  assert.equal(dialog(), null);
  assert.equal(document.querySelectorAll('[aria-modal="true"]').length, 1);
  assert.match(document.querySelector('[aria-modal="true"]').textContent, /Synthetic offer/);
  await clean();
  await act(async () => new Promise((resolve) => setTimeout(resolve, 25)));
  console.log(
    'Photo viewer: article boundaries, captions, link intent, image delivery/retry, focus, gestures, route cleanup, and popup coordination passed.',
  );
}
