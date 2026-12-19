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

export function Work() {
  return (
    <Section id="work" n="2" title="Selected work" note="Five builds. Photos where they exist, renders where they do not. Each build page has a working drawing too." hint="Hover a drawing to tilt it">
      <ol className="space-y-16 md:space-y-24">
        {projects.map((p, i) => (
          <li key={p.slug} className="group grid gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-10">
            <Reveal>
              <Link href={`/projects/${p.slug}/`} tabIndex={-1} aria-hidden="true" className="block">
                <Tilt max={6}>
                  {p.cover ? (
                    <ProjectImage img={p.cover} n={`2.${i + 1}`} fit="cover-box" noLink />
                  ) : (
                    <Figure n={`2.${i + 1}`} caption={p.kind} kind="illustration" plateClassName="aspect-[8/5]">
                      <FigurePlayer className="h-full w-full p-2">
                        <ProjectFigure id={p.figure} />
                      </FigurePlayer>
                    </Figure>
                  )}
                </Tilt>
              </Link>
            </Reveal>
            <Reveal delay={80} className="flex min-w-0 flex-col">
              <p className="mono text-[0.72rem] text-ink-3">
                {p.year}
                {p.role ? (
                  <>
                    {' '}
                    <span className="text-rule-strong">/</span> {p.role}
                  </>
                ) : null}
              </p>
              <h3 className="wide mt-2 text-[clamp(1.6rem,2.6vw,2.2rem)] font-[750] leading-[1] tracking-[-0.02em]">
                <Link href={`/projects/${p.slug}/`} className="transition-colors hover:text-signal">
                  {p.title}
                </Link>
              </h3>
              <p className="mt-3 max-w-[46ch] text-[1.02rem] leading-snug text-ink-2">{p.line}</p>
              <SpecTable specs={p.specs} dense className="mt-5" />
              <Link
                href={`/projects/${p.slug}/`}
                className="group/more mt-5 inline-flex min-h-11 items-center gap-2 self-start font-semibold text-ink transition-colors hover:text-signal"
              >
                Build notes
                <span className="sr-only">: {p.title}</span>
                <Icon name="arrow" className="transition-transform duration-200 group-hover/more:translate-x-1" />
              </Link>
            </Reveal>
          </li>
        ))}
      </ol>
      <Bench />
    </Section>
  );
}
