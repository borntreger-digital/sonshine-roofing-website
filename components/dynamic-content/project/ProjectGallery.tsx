'use client';

import * as React from 'react';
import Image, { type ImageProps } from 'next/image';
import { DirectusImage } from '@/components/media/DirectusImage';
import type { PublicImage } from '@/lib/content/public-image';
import { Expand } from 'lucide-react';
import Skeleton from '@/components/ui/Skeleton';
import type { ProjectImage } from '@/lib/content/project-types';
import PhotoViewer from '@/components/media/photo-viewer/PhotoViewer';
import type { PhotoItem } from '@/components/media/photo-viewer/types';

type GalleryImage = ProjectImage & { staticMedia?: PublicImage };

type ProjectGalleryProps = {
  images: GalleryImage[];
  projectTitle: string;
  appearance?: 'card' | 'flat';
};

const imageClassBase =
  'select-none object-cover object-center motion-safe:group-hover:scale-[1.06] motion-safe:transition duration-500 ease-out';

const containerBase =
  'relative overflow-hidden rounded-xl shadow-xl border border-blue-200 bg-slate-100';

export default function ProjectGallery({
  images,
  projectTitle,
  appearance = 'card',
}: ProjectGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  const previouslyFocused = React.useRef<HTMLElement | null>(null);

  const viewerImages = React.useMemo<PhotoItem[]>(
    () =>
      images.map((image, index) => ({
        ...image,
        id: `${image.url}-${index}`,
        rendering: 'managed',
      })),
    [images],
  );
  const closeModal = React.useCallback(() => setActiveIndex(null), []);

  return (
    <>
      {images.length > 0 ? (
        <section
          aria-label="Project Photos"
          className={
            appearance === 'card'
              ? 'p-4 sm:p-6 bg-white rounded-xl shadow-md border border-blue-200'
              : 'min-w-0'
          }
        >
          <h2 className="text-xl text-center md:text-left md:text-3xl">Photo Gallery</h2>
          <p
            className="text-xs flex items-center gap-2 justify-center md:justify-start md:text-sm text-slate-500"
            aria-live="off"
          >
            <span>Tap to expand an image</span>
            <Expand className="h-4 w-4 text-(--brand-blue)" aria-hidden="true" />
          </p>
          <div className="grid grid-cols-2 mt-4 gap-4 md:gap-6">
            {images.map((image, index) => (
              <GalleryImage
                key={`${image.url}-${index}`}
                image={image}
                projectTitle={projectTitle}
                onOpen={(event) => {
                  if (document.querySelector('[aria-modal="true"]')) return;
                  previouslyFocused.current = event.currentTarget;
                  setActiveIndex(index);
                }}
              />
            ))}
          </div>
        </section>
      ) : null}
      {activeIndex !== null ? (
        <PhotoViewer
          images={viewerImages}
          initialIndex={activeIndex}
          contextLabel={projectTitle}
          opener={previouslyFocused}
          onClose={closeModal}
        />
      ) : null}
    </>
  );
}

type GalleryImageProps = {
  image: GalleryImage;
  projectTitle: string;
  onOpen: React.MouseEventHandler<HTMLButtonElement>;
};

function GalleryImage({ image, projectTitle, onOpen }: GalleryImageProps) {
  const [loadedUrl, setLoadedUrl] = React.useState<string | null>(null);
  const loaded = loadedUrl === image.url;
  const handleLoad = React.useCallback(() => setLoadedUrl(image.url), [image.url]);
  const imageRef = React.useCallback(
    (node: HTMLImageElement | null) => {
      if (node?.complete && node.naturalWidth > 0) setLoadedUrl(image.url);
    },
    [image.url],
  );
  const alt = image.altText || projectTitle;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${containerBase} aspect-4/3 shadow-md group block w-full cursor-zoom-in focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-(--brand-blue)`}
      aria-label={`Open photo: ${alt}`}
    >
      {!loaded ? <Skeleton className="pointer-events-none absolute inset-0 h-full w-full" /> : null}
      <GalleryPhoto
        ref={imageRef}
        image={image}
        projectTitle={projectTitle}
        crop
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        className={`${imageClassBase} ${loaded ? 'opacity-100' : 'opacity-0'}`}
        onLoad={handleLoad}
        loading="lazy"
      />
      <span
        className="pointer-events-none absolute inset-0 grid place-items-center bg-linear-to-t from-black/50 via-black/20 to-transparent opacity-0 transition duration-200 ease-out group-active:opacity-100 group-focus-visible:opacity-100 group-hover:opacity-100"
        aria-hidden="true"
      >
        <span className="flex items-center justify-center rounded-lg bg-white/90 p-3 text-slate-900 shadow-xs transition group-active:scale-105 group-hover:scale-105">
          <Expand className="h-5 w-5" />
        </span>
      </span>
    </button>
  );
}

function GalleryPhoto({
  image,
  projectTitle,
  crop,
  ...props
}: Omit<ImageProps, 'src' | 'alt'> & {
  image: GalleryImage;
  projectTitle: string;
  crop?: boolean;
  ref?: React.Ref<HTMLImageElement>;
}) {
  if (image.staticMedia) return <DirectusImage {...props} media={image.staticMedia} crop={crop} />;
  return <Image {...props} src={image.url} alt={image.altText || projectTitle} />;
}
