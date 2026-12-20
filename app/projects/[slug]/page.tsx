import type { Metadata } from 'next';
import { TransitionLink as Link } from '@/components/fx/transition/TransitionLink';
import { notFound } from 'next/navigation';
import { getProject, projects } from '@/content/projects';
import { site } from '@/content/site';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { RfResults } from '@/components/work/RfResults';
import { SpecCount } from '@/components/projects/SpecCount';
import { Shot, ShotsProvider } from '@/components/projects/Shots';
import { ReadingProgress, SectionIndex } from '@/components/projects/ReadingRail';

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

  const lead = p.lead ?? p.cover;
  const gallery = p.gallery?.length ? (p.lead && p.cover ? [p.cover, ...p.gallery] : p.gallery) : [];
  const screens = p.screens ?? [];
  const images = [...(lead ? [lead] : []), ...gallery, ...screens];
  const g0 = lead ? 1 : 0;
  const s0 = g0 + gallery.length;

  const toc = [
    { id: 'parts', label: 'Parts and numbers' },
    { id: 'did', label: 'What I did' },
    ...(p.sections ?? []).map((s) => ({ id: sectionId(s.heading), label: s.heading })),
    ...(gallery.length ? [{ id: 'images', label: 'Images' }] : []),
    ...(screens.length ? [{ id: 'screens', label: 'On the screen' }] : []),
    ...(p.links?.length ? [{ id: 'links', label: 'Links' }] : []),
  ];

  return (
    <article className="pb-24 pt-24 md:pt-28">
      <ReadingProgress />
      <ShotsProvider images={images}>
      <div className="shell">
        <Link href="/#work" className="group inline-flex min-h-11 items-center gap-2 text-[0.9375rem] text-ink-2 hover:text-ink">
          <Icon name="arrow" className="rotate-180 transition-transform group-hover:-translate-x-1" />
          All work
        </Link>

        <header className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <p className="mono text-[0.75rem] text-ink-3">
              {p.kind} <span className="text-rule-strong">/</span> {p.year}
            </p>
            <h1 className="display mt-3 [overflow-wrap:normal]" style={{ fontSize: titleSize(p.title) }}>
              {p.title}
            </h1>
          </div>
          <div>
            <p className="wide max-w-[34ch] text-[clamp(1.15rem,1.8vw,1.4rem)] font-[560] leading-[1.25]">{p.line}</p>
            {p.role ? <p className="mt-3 text-[0.9375rem] text-ink-2">{p.role}</p> : null}
          </div>
        </header>

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div data-band="instrument" className="lead-stage pass-3d rounded-[8px] p-3 sm:p-5">
            {lead ? (
              <Shot index={0} eager />
            ) : (
              <div className="p-2 sm:p-6">
                <RfResults />
              </div>
            )}
          </div>
          <section aria-labelledby="parts">
            <h2 id="parts" className="sub-head scroll-mt-28">
              Parts and numbers
            </h2>
            <SpecCount specs={p.specs} className="mt-4" />
          </section>
        </div>

        <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,1fr)_13rem] lg:gap-x-16">
        <div className="grid min-w-0 gap-12">
          <h2 id="did" className="sub-head scroll-mt-28">What I did</h2>
          <ol className="max-w-[62ch] space-y-4">
            {p.did.map((d, k) => (
              <Reveal as="li" key={k} delay={k * 60} className="flex gap-4 text-[1.0625rem] leading-snug">
                <span className="mono tnum mt-1 shrink-0 text-[0.75rem] text-signal">{String(k + 1).padStart(2, '0')}</span>
                <span>{d}</span>
              </Reveal>
            ))}
          </ol>

          {p.sections?.map((s) => (
            <SectionBlock key={s.heading} id={sectionId(s.heading)} heading={s.heading} body={s.body} points={s.points} />
          ))}

          {gallery.length ? (
            <>
              <h2 id="images" className="sub-head scroll-mt-28">Images</h2>
              <div className="grid gap-8 sm:grid-cols-2">
                {gallery.map((g, k, arr) => (
                  <Shot
                    key={g.src}
                    index={g0 + k}
                    className={arr.length === 1 || (k === arr.length - 1 && k % 2 === 0) ? 'sm:col-span-2' : undefined}
                  />
                ))}
              </div>
            </>
          ) : null}

          {screens.length ? (
            <>
              <h2 id="screens" className="sub-head scroll-mt-28">On the screen</h2>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                {screens.map((g, k) => (
                  <Shot key={g.src} index={s0 + k} />
                ))}
              </div>
            </>
          ) : null}

          {p.links?.length ? (
            <>
              <h2 id="links" className="sub-head scroll-mt-28">Links</h2>
              <ul className="flex flex-wrap gap-3">
                {p.links.map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-rule-strong px-4 font-semibold transition-colors hover:border-signal hover:text-signal"
                    >
                      {l.label}
                      <Icon name="out" size={14} />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
        <aside className="hidden lg:block">
          <SectionIndex items={toc} />
        </aside>
        </div>

        <nav aria-label="More projects" className="mt-24 grid gap-4 border-t border-rule-strong pt-6 sm:grid-cols-2">
          <Link href={`/projects/${prev.slug}/`} className="group flex min-h-11 flex-col py-2">
            <span className="text-[0.9375rem] text-ink-3">Previous</span>
            <span className="h3-title transition-colors group-hover:text-signal">{prev.title}</span>
          </Link>
          <Link href={`/projects/${next.slug}/`} className="group flex min-h-11 flex-col py-2 sm:items-end sm:text-right">
            <span className="text-[0.9375rem] text-ink-3">Next</span>
            <span className="h3-title transition-colors group-hover:text-signal">{next.title}</span>
          </Link>
        </nav>
      </div>
      </ShotsProvider>
    </article>
  );
}

function sectionId(heading: string) {
  return `s-${heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

function SectionBlock({ id, heading, body, points }: { id: string; heading: string; body?: string; points?: string[] }) {
  return (
    <>
      <h2 id={id} className="sub-head scroll-mt-28">{heading}</h2>
      <div className="max-w-[62ch] text-[1.0625rem] leading-snug">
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
