import Link from 'next/link';
import { projects } from '@/content/projects';
import { Section } from '@/components/ui/Section';
import { Figure } from '@/components/ui/Figure';
import { SpecTable } from '@/components/ui/SpecTable';
import { Tilt } from '@/components/ui/Tilt';
import { Reveal } from '@/components/ui/Reveal';
import { Icon } from '@/components/ui/Icon';
import { ProjectFigure } from '@/components/figures/Figures';
import { FigurePlayer } from '@/components/figures/FigurePlayer';
import { Bench } from './Bench';
import { ProjectImage } from '@/components/ui/ProjectImage';

const LEAD = 'compatriot-v3';
const SCENE = 'vanguard-badge';

function Cover({ p, n, aspect }: { p: (typeof projects)[number]; n: string; aspect: string }) {
  return p.cover ? (
    <ProjectImage img={p.cover} n={n} fit="cover-box" noLink />
  ) : (
    <Figure n={n} caption={p.kind} kind="illustration" plateClassName={aspect}>
      <FigurePlayer className="h-full w-full p-2">
        <ProjectFigure id={p.figure} />
      </FigurePlayer>
    </Figure>
  );
}

/** The lead build, large. Vanguard follows as its own scene (Teardown), then the rest. */
export function Work() {
  const p = projects.find((x) => x.slug === LEAD)!;
  return (
    <Section id="work" n="2" title="Selected work" note="Five builds, from schematic to the people breaking them." hint="Hover a photo to tilt it">
      <article className="group grid gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:items-center xl:gap-12">
        <Reveal>
          <Link href={`/projects/${p.slug}/`} tabIndex={-1} aria-hidden="true" className="block">
            <Tilt max={6}>
              <Cover p={p} n="2.1" aspect="aspect-[8/5]" />
            </Tilt>
          </Link>
        </Reveal>
        <Reveal delay={80} className="flex min-w-0 flex-col">
          <Meta p={p} />
          <h3 className="display mt-3 text-[clamp(2.2rem,3.7vw,3.6rem)] leading-[0.92] [overflow-wrap:normal]">
            <Link href={`/projects/${p.slug}/`} className="transition-colors hover:text-signal">
              {p.title}
            </Link>
          </h3>
          <p className="mt-4 max-w-[40ch] text-[1.1rem] leading-snug text-ink-2">{p.line}</p>
          <SpecTable specs={p.specs} dense className="mt-6" />
          <More p={p} />
        </Reveal>
      </article>
    </Section>
  );
}

/** The other builds as a tighter three-up, then side work. */
export function WorkMore() {
  const rest = projects.filter((x) => x.slug !== LEAD && x.slug !== SCENE);
  return (
    <section aria-label="More builds" className="relative pb-20 pt-20 md:pb-28 md:pt-24">
      <div className="shell sheet">
        <div aria-hidden="true" />
        <div className="min-w-0">
          <ol className="grid gap-x-8 gap-y-14 md:grid-cols-3">
            {rest.map((p, i) => (
              <Reveal as="li" key={p.slug} delay={i * 90} className="group flex min-w-0 flex-col">
                <Link href={`/projects/${p.slug}/`} tabIndex={-1} aria-hidden="true" className="block">
                  <Tilt max={7}>
                    <Cover p={p} n={`2.${i + 3}`} aspect="aspect-[8/5]" />
                  </Tilt>
                </Link>
                <div className="mt-2 flex min-w-0 flex-1 flex-col">
                  <Meta p={p} />
                  <h3 className="wide mt-2 text-[clamp(1.35rem,1.9vw,1.65rem)] font-[750] leading-[1.02] tracking-[-0.02em]">
                    <Link href={`/projects/${p.slug}/`} className="transition-colors hover:text-signal">
                      {p.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-[0.98rem] leading-snug text-ink-2">{p.line}</p>
                  <SpecTable specs={p.specs.slice(0, 3)} dense className="mt-4" />
                  <More p={p} />
                </div>
              </Reveal>
            ))}
          </ol>
          <Bench />
        </div>
      </div>
    </section>
  );
}

function Meta({ p }: { p: (typeof projects)[number] }) {
  return (
    <p className="mono text-[0.75rem] text-ink-3">
      {p.year}
      {p.role ? (
        <>
          {' '}
          <span className="text-rule-strong">/</span> {p.role}
        </>
      ) : null}
    </p>
  );
}

function More({ p }: { p: (typeof projects)[number] }) {
  return (
    <Link
      href={`/projects/${p.slug}/`}
      className="group/more mt-4 inline-flex min-h-11 items-center gap-2 self-start font-semibold text-ink transition-colors hover:text-signal"
    >
      Build notes
      <span className="sr-only">: {p.title}</span>
      <Icon name="arrow" className="transition-transform duration-200 group-hover/more:translate-x-1" />
    </Link>
  );
}
