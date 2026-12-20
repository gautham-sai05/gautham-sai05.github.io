import type { GalleryImage } from '@/content/projects';
import { cn } from '@/lib/cn';
import { Figure } from './Figure';

/**
 * A project image (real or render) inside the Figure frame. Explicit width and
 * height reserve space, so nothing shifts when it loads. Renders sit on the
 * theme's plate; screenshots with white backgrounds sit on a white plate.
 */
export function ProjectImage({
  img,
  n,
  eager,
  fit = 'natural',
  noLink,
  className,
}: {
  img: GalleryImage;
  n?: string;
  eager?: boolean;
  /** 'cover-box' letterboxes the image into an 8:5 plate (homepage rhythm). */
  fit?: 'natural' | 'cover-box';
  noLink?: boolean;
  className?: string;
}) {
  return (
    <Figure
      n={n}
      caption={img.caption ?? img.alt}
      kind={img.kind}
      label={img.label}
      credit={img.credit}
      creditHref={img.creditHref}
      noLink={noLink}
      className={className}
      plateClassName={cn(img.onWhite && 'on-white bg-white', img.plate === 'dark' && 'border-black/40 bg-[#050607]', fit === 'cover-box' && 'aspect-[8/5]', img.kind === 'render' && 'dotgrid')}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={img.src}
        alt={img.alt}
        width={img.width}
        height={img.height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className={cn(fit === 'cover-box' ? 'h-full w-full object-contain p-3' : 'h-auto w-full', img.kind === 'render' && 'p-4')}
      />
    </Figure>
  );
}
