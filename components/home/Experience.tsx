import { experience } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { Reveal } from '@/components/ui/Reveal';
import { Icon } from '@/components/ui/Icon';
import { Tilt } from '@/components/ui/Tilt';

export function Experience() {
  return (
    <Section id="experience" n="5" title="Experience" note="Two roles, both running now.">
      <div className="border-t border-rule-strong">
        {experience.map((r, i) => (
          <Reveal key={r.org} delay={i * 60} className="group border-b border-rule py-10">
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-12">
              <div>
                <p className="flex items-center gap-2 text-[0.9375rem] text-ink-3">
                  <span className="led" data-on={r.current} data-blink="true" aria-hidden="true" />
                  <span className="mono tnum text-[0.75rem]">{r.period}</span>
                </p>
                <h3 className="h3-title mt-2 !text-[clamp(1.7rem,1.2rem+1.6vw,2.6rem)]">
                  {r.href ? (
                    <a href={r.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 transition-colors duration-200 hover:text-signal">
                      {r.org}
                      <Icon name="out" size={16} className="mt-1 text-ink-3" />
                    </a>
                  ) : (
                    r.org
                  )}
                </h3>
                <p className="mt-2 text-[1.0625rem] font-semibold text-ink-2">{r.role}</p>
                <ul className="mt-5 space-y-2 text-[1.0625rem] leading-snug">
                  {r.points.map((p) => (
                    <li key={p} className="flex gap-3">
                      <span className="mt-[0.6rem] h-px w-3 shrink-0 bg-signal" aria-hidden="true" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex min-w-0 flex-col justify-between gap-6">
                {r.photo ? (
                  <figure className="pass-3d md:ml-auto md:w-[min(100%,30rem)]">
                    <Tilt max={5} className="rounded-[8px]">
                      <div className="overflow-hidden rounded-[8px] border border-rule bg-bg-3 shadow-[var(--shadow-1)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={r.photo.src}
                          alt={r.photo.alt}
                          width={r.photo.width}
                          height={r.photo.height}
                          loading="lazy"
                          decoding="async"
                          className="drift aspect-[16/10] h-auto w-full object-cover"
                        />
                      </div>
                    </Tilt>
                    {r.photo.caption ? <figcaption className="mt-2.5 text-[0.9375rem] text-ink-3">{r.photo.caption}</figcaption> : null}
                  </figure>
                ) : null}
                {/* the bus: what this role puts on the wire */}
                <div className="relative mt-auto overflow-hidden rounded-[4px] border border-rule bg-bg-3 py-2" aria-hidden="true">
                  <div className="ticker flex w-max gap-3 group-hover:[animation-play-state:paused]">
                    {[...r.ships, ...r.ships, ...r.ships, ...r.ships].map((s, k) => (
                      <span key={k} className="mono flex shrink-0 items-center gap-2 text-[0.75rem] text-ink-2">
                        <span className="text-ink-3">TX {(0x100 + i * 0x40 + (k % r.ships.length)).toString(16).toUpperCase()}</span>
                        <span className="rounded-[4px] border border-rule-strong bg-bg-2 px-1.5 py-0.5 text-ink">{s}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
