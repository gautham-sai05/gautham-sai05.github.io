import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { SectionMotion } from '@/components/scroll/SectionMotion';

type Props = {
  id: string;
  /** Datasheet-style section number. The homepage is a document, so this is a real sequence. */
  n: string;
  title: string;
  /** One short line under the title. */
  note?: ReactNode;
  /** Tells the visitor what they can poke at in this section. */
  hint?: string;
  children: ReactNode;
  className?: string;
  /** Drop the rail and let content span the full width. */
  wide?: boolean;
};

export function Section({ id, n, title, note, hint, children, className, wide }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn('relative py-20 md:py-28', className)}>
      <div className={cn('shell', !wide && 'sheet')}>
        <SectionHeader id={id} n={n} title={title} note={note} hint={hint} sticky={!wide} />
        <div className="min-w-0" data-sr-stage="">
          {children}
        </div>
      </div>
      <SectionMotion />
    </section>
  );
}

export function SectionHeader({
  id,
  n,
  title,
  note,
  hint,
  sticky,
}: {
  id: string;
  n: string;
  title: string;
  note?: ReactNode;
  hint?: string;
  sticky?: boolean;
}) {
  return (
    <header data-sr-head="" className={cn('self-start', sticky && 'lg:sticky lg:top-24', !sticky && 'mb-10')}>
      <div className="tick-rule pt-4">
        <span data-sr-sweep="" aria-hidden="true" />
        <p className="mono text-xs tnum text-signal" aria-hidden="true">
          {n}
        </p>
        <h2 id={`${id}-title`} className="mt-2 text-[2rem] font-[750] leading-[0.95] tracking-[-0.02em] [font-variation-settings:'wdth'_108] md:text-[2.35rem]">
          <span data-sr-title="" className="block">
            {title}
          </span>
        </h2>
        {note ? <p className="mt-3 max-w-[34ch] text-[0.95rem] leading-snug text-ink-2">{note}</p> : null}
        {hint ? (
          <p className="mt-4 hidden items-center gap-2 text-xs text-ink-3 md:flex">
            <span className="led" data-on="true" data-blink="true" aria-hidden="true" />
            {hint}
          </p>
        ) : null}
      </div>
    </header>
  );
}
