'use client';

import * as React from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { DirectusImage } from '@/components/media/DirectusImage';
import { useHydrated } from '@/lib/ui/use-hydrated';
import { useGalleryModal } from './useGalleryModal';
import { useGalleryGestures } from './useGalleryGestures';
import type { PhotoItem } from './types';
import styles from './PhotoViewer.module.css';

type PhotoViewerProps = {
  images: PhotoItem[];
  initialIndex: number;
  contextLabel: string;
  opener: React.RefObject<HTMLElement | null>;
  onClose: () => void;
};

/** Mount for one opening. Both grid and article callers share navigation and lifecycle. */
export default function PhotoViewer({
  images,
  initialIndex,
  contextLabel,
  opener,
  onClose,
}: PhotoViewerProps) {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const [openedPathname] = React.useState(pathname);
  const [activeId, setActiveId] = React.useState(() => images[initialIndex]?.id);
  const activeIndex = images.findIndex((image) => image.id === activeId);
  const image = pathname === openedPathname ? images[activeIndex] : undefined;
  const onPrevious = React.useCallback(() => {
    setActiveId((id) => {
      const index = images.findIndex((item) => item.id === id);
      return index < 0 ? id : images[(index - 1 + images.length) % images.length]?.id;
    });
  }, [images]);
  const onNext = React.useCallback(() => {
    setActiveId((id) => {
      const index = images.findIndex((item) => item.id === id);
      return index < 0 ? id : images[(index + 1) % images.length]?.id;
    });
  }, [images]);

  React.useEffect(() => {
    if (!image) onClose();
  }, [image, onClose]);

  return hydrated && image
    ? createPortal(
        <PhotoDialog
          image={image}
          contextLabel={contextLabel}
          activeIndex={activeIndex}
          totalImages={images.length}
          opener={opener}
          onClose={onClose}
          onPrevious={onPrevious}
          onNext={onNext}
        />,
        document.body,
      )
    : null;
}

type PhotoDialogProps = {
  image: PhotoItem;
  contextLabel: string;
  activeIndex: number;
  totalImages: number;
  opener: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
};

function PhotoDialog({
  image,
  contextLabel,
  activeIndex,
  totalImages,
  opener,
  onClose,
  onPrevious,
  onNext,
}: PhotoDialogProps) {
  const { dialogRef, closeRef } = useGalleryModal(opener, onClose, onPrevious, onNext);
  const { stageRef, backdropRef } = useGalleryGestures(
    totalImages > 1,
    onPrevious,
    onNext,
    onClose,
  );
  const reducedMotion = useReducedMotion();
  const id = React.useId();

  return (
    <motion.div
      ref={dialogRef}
      className={styles.dialog}
      data-photo-viewer=""
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-counter ${id}-instructions`}
      tabIndex={-1}
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reducedMotion ? 0 : 0.15 }}
    >
      <div ref={backdropRef} className={styles.backdrop}>
        <div className={styles.panel}>
          <div className={styles.header}>
            <h2 id={`${id}-title`} className={styles.title}>
              Photo gallery
            </h2>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close image viewer"
              className={styles.control}
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
          <p id={`${id}-instructions`} className="sr-only">
            {totalImages > 1
              ? 'Use the arrow buttons, Left and Right keys, or swipe on the image to browse. '
              : ''}
            Press Escape to close.
          </p>
          <div ref={stageRef} className={styles.stage}>
            <LightboxImage
              key={`${image.id}:${image.url}`}
              image={image}
              contextLabel={contextLabel}
              onRetry={() => closeRef.current?.focus({ preventScroll: true })}
            />
          </div>
          <div className={styles.footer}>
            <div className={styles.navigation}>
              {totalImages > 1 ? (
                <NavButton ariaLabel="Previous image" onClick={onPrevious}>
                  <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                </NavButton>
              ) : null}
              <span
                id={`${id}-counter`}
                className={styles.counter}
                style={{ minWidth: `max(8.75rem, ${10 + String(totalImages).length * 2}ch)` }}
                aria-live="polite"
                aria-atomic="true"
              >
                Image {activeIndex + 1} of {totalImages}
              </span>
              {totalImages > 1 ? (
                <NavButton ariaLabel="Next image" onClick={onNext}>
                  <ChevronRight className="h-6 w-6" aria-hidden="true" />
                </NavButton>
              ) : null}
            </div>
            {totalImages > 1 ? (
              <p className={styles.hint} aria-hidden="true">
                Swipe to browse
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function LightboxImage({
  image,
  contextLabel,
  onRetry,
}: {
  image: PhotoItem;
  contextLabel: string;
  onRetry: () => void;
}) {
  const [status, setStatus] = React.useState<'loading' | 'loaded' | 'error'>('loading');
  const [attempt, setAttempt] = React.useState(0);
  const imageRef = React.useCallback((node: HTMLImageElement | null) => {
    if (node?.complete && node.naturalWidth > 0) setStatus('loaded');
  }, []);

  return (
    <>
      <ViewerPhoto
        key={attempt}
        ref={imageRef}
        image={image}
        contextLabel={contextLabel}
        className={`${styles.image} ${status !== 'loaded' ? styles.imagePending : ''}`}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
      />
      {status !== 'loaded' ? (
        <div className={styles.imageStatus}>
          <span>{status === 'error' ? 'Image couldn’t load' : 'Loading image…'}</span>
          {status === 'error' ? (
            <button
              type="button"
              className={styles.retry}
              onClick={() => {
                onRetry();
                setStatus('loading');
                setAttempt((value) => value + 1);
              }}
            >
              Retry image
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function ViewerPhoto({
  image,
  contextLabel,
  ...props
}: {
  image: PhotoItem;
  contextLabel: string;
  ref: React.Ref<HTMLImageElement>;
  className: string;
  onLoad: () => void;
  onError: () => void;
}) {
  const alt = image.altText || contextLabel;
  if (image.rendering === 'native') {
    // CMS article URLs retain native delivery, including GIFs and external hosts.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        {...props}
        src={image.url}
        alt={alt}
        loading="eager"
        decoding="async"
        draggable={false}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
        }}
      />
    );
  }
  // vinext supplies an inline cover default for fill images.
  const managedProps = {
    ...props,
    fill: true,
    sizes: '(min-width: 1024px) 1024px, 100vw',
    draggable: false,
    style: { objectFit: 'contain' as const },
  };
  if (image.staticMedia) return <DirectusImage {...managedProps} media={image.staticMedia} />;
  return <Image {...managedProps} src={image.url} alt={alt} />;
}

type NavButtonProps = {
  ariaLabel: string;
  onClick: () => void;
  children: React.ReactNode;
};

function NavButton({ ariaLabel, onClick, children }: NavButtonProps) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        // Safari does not focus a button after a pointer activation.
        e.currentTarget.focus({ preventScroll: true });
        onClick();
      }}
      className={styles.control}
    >
      {children}
    </button>
  );
}
