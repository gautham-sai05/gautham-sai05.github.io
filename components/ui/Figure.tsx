import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

const kindLabel = { illustration: 'Drawing', render: 'Render', real: 'From the repo' } as const;

/**
 * Datasheet figure: a plate plus a caption line. Third-party images pass
 * `credit` and `creditHref`; the plate then links to the source.
 */
export function Figure({
  n,
  caption,
  kind,
  label,
  credit,
  creditHref,
  noLink,
  children,
  className,
  plateClassName,
}: {
  n?: string;
  caption: ReactNode;
  kind: keyof typeof kindLabel;
  /** Overrides the kind label ('Photo', 'Screenshot'). */
  label?: string;
  credit?: string;
  creditHref?: string;
  /** Set when the figure already sits inside a link. */
  noLink?: boolean;
  children: ReactNode;
  className?: string;
  plateClassName?: string;
}) {
  return (
    <figure className={cn('min-w-0', className)}>
      {creditHref && !noLink ? (
        <a
          href={creditHref}
          target="_blank"
          rel="noopener noreferrer"
          title={credit}
          aria-label={credit ?? 'Image source'}
          className={cn('relative block overflow-hidden rounded-[6px] border border-rule bg-bg-2 shadow-[var(--shadow-1)]', plateClassName)}
        >
          {children}
        </a>
      ) : (
        <div className={cn('relative overflow-hidden rounded-[6px] border border-rule bg-bg-2 shadow-[var(--shadow-1)]', plateClassName)}>
          {children}
        </div>
      )}
      <figcaption className="mt-2.5 text-[0.9375rem] leading-snug text-ink-3">
        <span className="flex items-baseline gap-3">
          {n ? <span className="mono shrink-0 text-signal">Fig. {n}</span> : null}
          <span className="min-w-0">{caption}</span>
        </span>
      </figcaption>
    </figure>
  );
}
