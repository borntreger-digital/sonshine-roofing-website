'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import PhotoViewer from './PhotoViewer';
import { readInlinePhoto, refreshInlinePhoto } from './inline-images';
import type { PhotoItem } from './types';
import styles from './InlinePhotoGallery.module.css';

type Props = {
  rootSelector: string;
  contentKey: string;
  contextLabel: string;
  assetOrigin?: string;
};

export default function InlinePhotoGallery(props: Props) {
  const pathname = usePathname();
  return <ArticlePhotos key={`${pathname}:${props.rootSelector}:${props.contentKey}`} {...props} />;
}

function ArticlePhotos({ rootSelector, contextLabel, assetOrigin }: Props) {
  const [selection, setSelection] = React.useState<{
    images: PhotoItem[];
    initialIndex: number;
  } | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const closeModal = React.useCallback(() => setSelection(null), []);

  React.useEffect(() => {
    const root = document.querySelector(rootSelector);
    if (!(root instanceof HTMLElement)) return;
    // The route supplies one SSR block containing imported HTML only. Capture it
    // once; never rescan the page or discover controls added by this enhancement.
    const candidates = Array.from(root.querySelectorAll('img')).filter(
      (node) => node instanceof HTMLImageElement,
    );
    const entries = candidates.flatMap((node, index) => {
      const photo = readInlinePhoto(node, index, root, assetOrigin);
      return photo ? [{ node, photo }] : [];
    });
    const cleanup: Array<() => void> = [];

    entries.forEach(({ node, photo }, index) => {
      const anchor = node.closest('a');
      const wrapper = anchor ? null : document.createElement('button');
      if (wrapper) {
        wrapper.type = 'button';
        wrapper.style.display =
          getComputedStyle(node).display === 'block' ? 'block' : 'inline-block';
        node.before(wrapper);
        wrapper.appendChild(node);
      }
      const trigger: HTMLElement = anchor ?? wrapper!;
      const saved = [
        'class',
        'role',
        'aria-label',
        'aria-haspopup',
        'data-inline-photo-trigger',
      ].map((name) => [name, trigger.getAttribute(name)] as const);
      const imageClass = node.getAttribute('class');
      trigger.classList.add(styles.trigger);
      trigger.setAttribute('data-inline-photo-trigger', '');
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-label', `Open photo: ${photo.altText}`);
      if (anchor) trigger.setAttribute('role', 'button');
      node.classList.add(styles.image);
      const overlay = document.createElement('span');
      overlay.className = styles.overlay;
      overlay.setAttribute('aria-hidden', 'true');
      const icon = document.createElement('span');
      icon.className = styles.icon;
      overlay.appendChild(icon);
      trigger.appendChild(overlay);

      const open = () => {
        if (document.querySelector('[aria-modal="true"]')) return;
        // Read sources at activation so lazy/currentSrc selection can finish first.
        const images = entries.map((entry) => refreshInlinePhoto(entry.photo, entry.node));
        opener.current = trigger;
        setSelection({ images, initialIndex: index });
      };
      const onClick = (event: MouseEvent) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey
        )
          return;
        event.preventDefault();
        open();
      };
      const onKey = (event: KeyboardEvent) => {
        // Native buttons and anchor Enter already synthesize one click.
        if (
          !anchor ||
          event.key !== ' ' ||
          event.repeat ||
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey
        )
          return;
        event.preventDefault();
        open();
      };
      trigger.addEventListener('click', onClick);
      trigger.addEventListener('keydown', onKey);
      cleanup.push(() => {
        trigger.removeEventListener('click', onClick);
        trigger.removeEventListener('keydown', onKey);
        overlay.remove();
        saved.forEach(([name, value]) => {
          if (value === null) trigger.removeAttribute(name);
          else trigger.setAttribute(name, value);
        });
        if (imageClass === null) node.removeAttribute('class');
        else node.setAttribute('class', imageClass);
        if (wrapper?.contains(node)) wrapper.replaceWith(node);
      });
    });
    return () => cleanup.forEach((undo) => undo());
  }, [rootSelector, assetOrigin]);

  return selection ? (
    <PhotoViewer {...selection} contextLabel={contextLabel} opener={opener} onClose={closeModal} />
  ) : null;
}
