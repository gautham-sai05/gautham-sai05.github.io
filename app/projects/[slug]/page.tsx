import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject, projects } from '@/content/projects';
import { site } from '@/content/site';
import { Figure } from '@/components/ui/Figure';
import { SpecTable } from '@/components/ui/SpecTable';
import { Tilt } from '@/components/ui/Tilt';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { ProjectFigure } from '@/components/figures/Figures';
import { FigurePlayer } from '@/components/figures/FigurePlayer';
import { ProjectImage } from '@/components/ui/ProjectImage';

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.line,
    alternates: { canonical: `/projects/${p.slug}/` },
    openGraph: { title: `${p.title} | ${site.name}`, description: p.line, url: `${site.url}/projects/${p.slug}/`, images: ['/og.png'] },
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  const i = projects.findIndex((x) => x.slug === p.slug);
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];

  return (
    <article className="pb-24 pt-24 md:pt-28">
      <div className="shell">
        <Link href="/#work" className="group inline-flex min-h-11 items-center gap-2 text-[0.9rem] text-ink-2 hover:text-ink">
          <Icon name="arrow" className="rotate-180 transition-transform group-hover:-translate-x-1" />
          All work
        </Link>

        <header className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <p className="mono text-[0.72rem] text-ink-3">
              {p.kind} <span className="text-rule-strong">/</span> {p.year}
            </p>
            <h1 className="display mt-3 [overflow-wrap:normal]" style={{ fontSize: titleSize(p.title) }}>
              {p.title}
            </h1>
          </div>
          <div>
            <p className="wide max-w-[34ch] text-[clamp(1.15rem,1.8vw,1.4rem)] font-[560] leading-[1.25]">{p.line}</p>
            {p.role ? <p className="mt-3 text-[0.92rem] text-ink-2">{p.role}</p> : null}
          </div>
        </header>

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Tilt max={4}>
            {p.lead ?? p.cover ? (
              <ProjectImage img={(p.lead ?? p.cover)!} n="1" eager className={p.lead?.plate === 'dark' ? 'mx-auto max-w-[34rem]' : undefined} />
            ) : (
              <Drawing p={p} n="1" />
            )}
          </Tilt>
          <section aria-labelledby="parts">
            <h2 id="parts" className="wide text-[1.35rem] font-[750]">Parts and numbers</h2>
            <SpecTable specs={p.specs} className="mt-4" />
          </section>
        </div>

        <div className="mt-16 grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <h2 className="wide text-[1.35rem] font-[750] lg:sticky lg:top-24 lg:self-start">What I did</h2>
          <ol className="max-w-[62ch] space-y-4">
            {p.did.map((d, k) => (
              <Reveal as="li" key={k} delay={k * 60} className="flex gap-4 text-[1.08rem] leading-snug">
                <span className="mono tnum mt-1 shrink-0 text-[0.7rem] text-signal">{String(k + 1).padStart(2, '0')}</span>
                <span>{d}</span>
              </Reveal>
            ))}
          </ol>

          {p.sections?.map((s) => (
            <SectionBlock key={s.heading} heading={s.heading} body={s.body} points={s.points} />
          ))}

          {p.gallery?.length ? (
            <>
              <h2 className="wide text-[1.35rem] font-[750] lg:sticky lg:top-24 lg:self-start">Images</h2>
              <div className="grid gap-8 sm:grid-cols-2">
                {(p.lead && p.cover ? [p.cover, ...p.gallery] : p.gallery).map((g, k, arr) => (
                  <ProjectImage key={g.src} img={g} n={`${k + 2}`} className={arr.length === 1 || (k === arr.length - 1 && k % 2 === 0) ? 'sm:col-span-2' : undefined} />
                ))}
              </div>
            </>
          ) : null}

          {p.screens?.length ? (
            <>
              <h2 className="wide text-[1.35rem] font-[750] lg:sticky lg:top-24 lg:self-start">On the screen</h2>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                {p.screens.map((g) => (
                  <ProjectImage key={g.src} img={g} />
                ))}
              </div>
            </>
          ) : null}

          {p.cover ? (
            <>
              <h2 className="wide text-[1.35rem] font-[750] lg:sticky lg:top-24 lg:self-start">Block diagram</h2>
              <Drawing p={p} n={`${(p.gallery?.length ?? 0) + (p.lead && p.cover ? 3 : 2)}`} />
            </>
          ) : null}

          {p.links?.length ? (
            <>
              <h2 className="wide text-[1.35rem] font-[750]">Links</h2>
              <ul className="flex flex-wrap gap-3">
                {p.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-rule-strong px-4 font-semibold transition-colors hover:border-signal hover:text-signal">
                      {l.label}
                      <Icon name="out" size={14} />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>

        <nav aria-label="More projects" className="mt-24 grid gap-4 border-t border-rule-strong pt-6 sm:grid-cols-2">
          <Link href={`/projects/${prev.slug}/`} className="group flex min-h-11 flex-col py-2">
            <span className="text-[0.8rem] text-ink-3">Previous</span>
            <span className="wide text-[1.3rem] font-[750] transition-colors group-hover:text-signal">{prev.title}</span>
          </Link>
          <Link href={`/projects/${next.slug}/`} className="group flex min-h-11 flex-col py-2 sm:items-end sm:text-right">
            <span className="text-[0.8rem] text-ink-3">Next</span>
            <span className="wide text-[1.3rem] font-[750] transition-colors group-hover:text-signal">{next.title}</span>
          </Link>
        </nav>
      </div>
    </article>
  );
}

function Drawing({ p, n }: { p: NonNullable<ReturnType<typeof getProject>>; n: string }) {
  return (
    <Figure n={n} caption={`${p.title}: block diagram, drawn from the parts list`} kind="illustration" plateClassName="aspect-[8/5]">
      <FigurePlayer className="h-full w-full p-3">
        <div className="h-full w-full" data-flood={p.figure === 'can' ? 'true' : undefined}>
          <ProjectFigure id={p.figure} />
        </div>
      </FigurePlayer>
    </Figure>
  );
}

function SectionBlock({ heading, body, points }: { heading: string; body?: string; points?: string[] }) {
  return (
    <>
      <h2 className="wide text-[1.35rem] font-[750] lg:sticky lg:top-24 lg:self-start">{heading}</h2>
      <div className="max-w-[62ch] text-[1.05rem] leading-snug">
        {body ? <p>{body}</p> : null}
        {points?.length ? (
          <ul className="mt-2 space-y-2">
            {points.map((pt) => (
              <li key={pt} className="flex gap-3">
                <span className="mt-[0.6rem] h-px w-3 shrink-0 bg-signal" aria-hidden="true" />
                {pt}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </>
  );
}

/** Size the title so its longest word fits the column at every width: no mid-word breaks. */
function titleSize(title: string) {
  const longest = Math.max(...title.split(/\s+/).map((w) => w.length));
  // Archivo at wdth 125 / 800 runs about 0.74em per character.
  const vw = (88 / (longest * 0.74)).toFixed(2);
  const lg = (47 / (longest * 0.74)).toFixed(2);
  return `clamp(1.75rem, min(7vw, ${vw}vw), min(6.2rem, ${lg}vw))`;
}
