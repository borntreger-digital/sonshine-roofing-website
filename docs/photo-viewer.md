# Shared photo viewer

`components/media/photo-viewer/PhotoViewer.tsx` is the photo modal for blog
articles, project galleries, and the truck listing. Project and truck pages keep
their existing card/flat thumbnail layouts and explicitly supplied image lists.

## Blog image boundary

`InlinePhotoGallery` enhances only the imported HTML inside `#article-root`.
The route supplies a content key and the public asset base from the same sealed
editorial snapshot. Featured/hero elements, page icons, sidebar imagery, and
related-post thumbnails are outside the gallery. Figure captions stay in the
article; the viewer retains alt text but does not display captions.

One article is one gallery, in document order, with wraparound navigation.
Repeated URLs remain separate occurrences. Unlinked images and image-only links
to recognized image files or approved Directus asset routes can open the viewer.
Page links, downloads, hash links, and anchors containing text or several images
retain navigation. Ctrl/Cmd-click and other modified clicks retain browser behavior.
Image size and missing alt text do not determine eligibility.

The adapter captures image nodes before inserting controls and does not scan the
whole page or observe subsequently inserted images. A route/content-key change
remounts it and removes its wrappers, listeners, and temporary attributes. Preserve
this source boundary when adding article features. Sanitization and CMS ownership
remain in the existing content pipeline.

## Viewer behavior

The shared viewer owns navigation, loading/error/retry states, keyboard focus,
background inert state, scroll locking, and touch gestures. Each opening records
its actual trigger. Closing restores that trigger; route changes release the lock
without restoring the previous route's scroll. Removing the active occurrence
closes the viewer safely. The timed special-offer popup waits for active modals.

Project and truck images retain managed image delivery and static-media metadata.
Article URLs use native images to preserve existing external-host and format
support. Only the active full-size photo is mounted. Both rendering paths explicitly
contain the image inside the existing project stage. Native pinch zoom remains
available; custom pan/zoom and an open-original control are outside this change.

## Verification

`npm run verify:react-readiness` runs the synthetic behavioral fixtures in
`scripts/photo-viewer-checks.mjs`: source exclusions, captions, link intent,
occurrence ordering, retry, focus, swipe cancellation, route cleanup, empty and
changing galleries, managed media, and timed-popup coordination.

Also run the repository baseline checks, `verify:video-playback`, and
`verify:special-offer-flow` when changing these shared interactions. Use real-browser
checks for layout, short viewports, keyboard focus, and touch/zoom behavior; DOM
fixtures alone do not establish visual or assistive-technology compatibility.
