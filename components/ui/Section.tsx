import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { SectionMotion } from '@/components/scroll/SectionMotion';

type Props = {
  id: string;
  /** Datasheet-style section number. The homepage is a document, so this is a real sequence. */
  n: string;
  title: string;
  /** One short line beside the title. */
  note?: ReactNode;
  /** The verb for what can be played with here. Shown with the probe dot. */
  hint?: string;
  children: ReactNode;
  className?: string;
  /** paper (the page) or instrument (a scoped dark band). */
  band?: 'paper' | 'instrument';
  /** Extra content rendered after the shell, full bleed (e.g. a scroll rail). */
  after?: ReactNode;
};

/**
 * The one section pattern: a ruled header across the full shell (index, title,
 * note, play cue), then content at full width.
 */
export function Section({ id, n, title, note, hint, children, className, band = 'paper', after }: Props) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      data-band={band}
      className={cn('band relative py-14 md:py-20', className)}
    >
      <div className="shell">
        <SectionHeader id={id} n={n} title={title} note={note} hint={hint} />
        <div className="min-w-0" data-sr-stage="">
          {children}
        </div>
      </div>
      {after}
      <SectionMotion />
    </section>
  );
}

export function SectionHeader({ id, n, title, note, hint }: { id: string; n: string; title: string; note?: ReactNode; hint?: string }) {
  return (
    <header data-sr-head="" className="mb-10 md:mb-12">
      <div className="tick-rule live-rule pt-4">
        <span data-sr-sweep="" aria-hidden="true" />
        <div className="grid gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end">
          <div className="flex items-start gap-4">
            <p className="mono mt-[0.35em] text-[0.75rem] tnum text-signal" aria-hidden="true">
              {n.padStart(2, '0')}
            </p>
            <h2 id={`${id}-title`} className="h2-title">
              <span data-sr-title="" className="block">
                {title}
              </span>
            </h2>
          </div>
          {note || hint ? (
            <div className="lg:pb-1.5">
              {note ? <p className="max-w-[40ch] text-[1.0625rem] leading-snug text-ink-2">{note}</p> : null}
              {hint ? (
                <p className="cue mt-2">
                  <span className="probe" aria-hidden="true" />
                  {hint}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
