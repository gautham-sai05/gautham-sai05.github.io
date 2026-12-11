import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Datasheet figure: a plate plus a caption line. `kind` is printed so a
 * visitor can always tell a drawing from a real image.
 */
export function Figure({
  n,
  caption,
  kind,
  children,
  className,
  plateClassName,
}: {
  n?: string;
  caption: ReactNode;
  kind: 'illustration' | 'real';
  children: ReactNode;
  className?: string;
  plateClassName?: string;
}) {
  return (
    <figure className={cn('min-w-0', className)}>
      <div className={cn('relative overflow-hidden rounded-[6px] border border-rule bg-bg-2 shadow-[var(--shadow-1)]', plateClassName)}>
        {children}
      </div>
      <figcaption className="mt-2.5 flex items-baseline gap-3 text-[0.8rem] leading-snug text-ink-3">
        {n ? <span className="mono shrink-0 text-signal">Fig. {n}</span> : null}
        <span className="min-w-0">{caption}</span>
        <span className="ml-auto shrink-0 text-[0.72rem]">{kind === 'illustration' ? 'Drawing' : 'From the repo'}</span>
      </figcaption>
    </figure>
  );
}
