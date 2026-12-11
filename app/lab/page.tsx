import type { Metadata } from 'next';
import Link from 'next/link';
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
        <p className="mono text-[0.72rem] text-ink-3">/lab</p>
        <h1 className="display mt-3 text-[clamp(3rem,9vw,8rem)]">Lab</h1>
        <p className="wide mt-5 max-w-[36ch] text-[clamp(1.15rem,1.8vw,1.45rem)] font-[560] leading-[1.25]">
          Attacks you can run in a browser tab. Nothing leaves your machine.
        </p>

        <div className="mt-14 space-y-16">
          {labBays.map((bay, i) => (
            <section key={bay.id} aria-labelledby={`${bay.id}-title`} className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
              <header className="tick-rule self-start pt-4 lg:sticky lg:top-24">
                <p className="mono text-xs text-signal">Bay {i + 1}</p>
                <h2 id={`${bay.id}-title`} className="wide mt-2 text-[1.7rem] font-[750] leading-[1]">
                  {bay.title}
                </h2>
                <p className="mt-3 text-[0.95rem] leading-snug text-ink-2">{bay.line}</p>
                <p className="mt-3 text-[0.85rem] text-ink-3">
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
