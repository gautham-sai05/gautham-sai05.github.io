import type { Metadata } from 'next';
import { buildCatalog } from '@/components/projects/catalog';
import { ProjectIndex } from '@/components/projects/ProjectIndex';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Five hardware and security builds by Gautham Sai.',
  alternates: { canonical: '/projects/' },
};

const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const say = (n: number) => words[n] ?? String(n);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function ProjectsIndex() {
  const entries = buildCatalog();
  const main = entries.filter((e) => e.group === 'main').length;
  const side = entries.length - main;

  return (
    <div className="pb-24 pt-24 md:pt-28">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <p className="mono text-[0.75rem] text-ink-3">/projects · index</p>
            <h1 className="display mt-3 text-[clamp(3rem,9vw,8rem)]">Projects</h1>
          </div>
          <div className="max-w-[40ch] lg:pb-2">
            <p className="wide text-[clamp(1.1rem,1.6vw,1.35rem)] font-[560] leading-[1.25]">
              {cap(say(main))} case studies and {say(side)} side projects. Each row has a probe on it.
            </p>
            <p className="mono mt-3 text-[0.75rem] leading-relaxed text-ink-3">
              <span className="pj-hint-fine">Hover or focus a row to see its signal. ↑ ↓ move, enter opens.</span>
              <span className="pj-hint-touch">Tap a row to open it.</span>
            </p>
          </div>
        </div>

        <ProjectIndex entries={entries} />
      </div>
      <style>{`.pj-hint-touch{display:none}@media (hover:none),(pointer:coarse){.pj-hint-touch{display:inline}.pj-hint-fine{display:none}}`}</style>
    </div>
  );
}
