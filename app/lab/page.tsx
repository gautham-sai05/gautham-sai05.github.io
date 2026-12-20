import type { Metadata } from 'next';
import { TransitionLink as Link } from '@/components/fx/transition/TransitionLink';
import { labBays } from '@/content/lab';
import { LabMount } from '@/components/lab/LabMount';

export const metadata: Metadata = {
  title: 'Lab',
  description: 'Interactive demos from my hardware security work: a CAN bus attack simulator and a power analysis bench.',
  alternates: { canonical: '/lab/' },
};

export default function LabPage() {
  return (
    <div className="pb-24 pt-24 md:pt-28">
      <div className="shell">
        <p className="mono text-[0.75rem] text-ink-3">/lab</p>
        <h1 className="display mt-3 text-[clamp(3rem,9vw,8rem)]">Lab</h1>
        <p className="wide mt-5 max-w-[36ch] text-[clamp(1.15rem,1.8vw,1.45rem)] font-[560] leading-[1.25]">
          Attacks you can run in a browser tab. Nothing leaves your machine.
        </p>

        <div className="mt-14 space-y-16">
          {labBays.map((bay, i) => (
            <section key={bay.id} aria-labelledby={`${bay.id}-title`} className="band grid gap-6">
              <header className="tick-rule live-rule grid gap-x-10 gap-y-3 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-end">
                <div className="flex items-start gap-4">
                  <p className="mono mt-[0.45em] text-[0.75rem] tnum text-signal">{String(i + 1).padStart(2, '0')}</p>
                  <h2 id={`${bay.id}-title`} className="h2-title min-w-0 break-words !text-[clamp(1.6rem,1rem+2.4vw,3rem)]">
                    {bay.title}
                  </h2>
                </div>
                <div className="lg:pb-1">
                  <p className="text-[1.0625rem] leading-snug text-ink-2">{bay.line}</p>
                  <p className="mt-2 text-[0.9375rem] text-ink-3">
                    From:{' '}
                    {bay.from.href.startsWith('/') ? (
                      <Link href={bay.from.href} className="ulink text-ink-2">
                        {bay.from.label}
                      </Link>
                    ) : (
                      <a href={bay.from.href} target="_blank" rel="noopener noreferrer" className="ulink text-ink-2">
                        {bay.from.label}
                      </a>
                    )}
                  </p>
                </div>
              </header>
              <div className="rounded-[10px] border border-black/40 bg-[var(--scope-bezel)] p-1.5 shadow-[var(--shadow-2)] sm:p-2">
                <LabMount bay={bay} />
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
