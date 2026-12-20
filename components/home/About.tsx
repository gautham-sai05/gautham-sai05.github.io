import { about, milestones } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { Reveal } from '@/components/ui/Reveal';
import { PathTimeline } from './PathTimeline';
import { AboutKnock } from './AboutKnock';

export function About() {
  return (
    <Section id="about" n="1" title="About">
      <AboutKnock target="about-title" />
      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-16">
        <div className="xl:sticky xl:top-24 xl:self-start">
          <div className="space-y-4">
            {about.lines.map((line, i) => (
              <Reveal as="p" key={i} delay={i * 90} className="max-w-[34ch] text-[clamp(1.2rem,1.9vw,1.5rem)] font-[500] leading-[1.3] tracking-[-0.005em]">
                {line}
              </Reveal>
            ))}
          </div>

          <dl className="mt-10 grid grid-cols-1 gap-x-8 border-t border-rule-strong sm:grid-cols-2">
            {about.facts.map((f) => (
              <div key={f.k} className="flex items-baseline gap-4 border-b border-rule py-2.5 text-[0.9375rem]">
                <dt className="w-14 shrink-0 text-ink-3">{f.k}</dt>
                <dd>{f.v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8">
            <p className="text-[0.9375rem] text-ink-3">
              Daily driver: <span className="mono text-[0.9375rem] text-ink-2">{about.setup}</span>
            </p>
          </div>
        </div>

        <div>
          <p className="mb-3 text-[0.9375rem] text-ink-3">How I got here</p>
          <PathTimeline items={milestones} />
        </div>
      </div>
    </Section>
  );
}
