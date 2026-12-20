import { experience } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { Reveal } from '@/components/ui/Reveal';
import { Icon } from '@/components/ui/Icon';

export function Experience() {
  const rows = experience.filter((r) => !r.photo);
  const bands = experience.filter((r) => r.photo);
  return (
    <>
      <Section id="experience" n="4" title="Experience" note="Two roles, both running now." hint="Hover a role to pause its bus">
        <div className="border-t border-rule-strong">
          {rows.map((r, i) => (
            <Reveal key={r.org} delay={i * 80} className="group border-b border-rule py-8">
              <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-10">
                <div>
                  <p className="flex items-center gap-2 text-[0.85rem] text-ink-3">
                    <span className="led" data-on={r.current} data-blink="true" aria-hidden="true" />
                    <span className="mono tnum text-[0.72rem]">{r.period}</span>
                  </p>
                  <h3 className="wide mt-2 text-[clamp(1.7rem,3vw,2.5rem)] font-[800] leading-[0.95] tracking-[-0.02em]">
                    {r.href ? (
                      <a
                        href={r.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-start gap-2 transition-colors hover:text-signal"
                      >
                        {r.org}
                        <Icon name="out" size={16} className="mt-1 text-ink-3" />
                      </a>
                    ) : (
                      r.org
                    )}
                  </h3>
                  <p className="mt-2 text-[1.05rem] font-semibold text-ink-2">{r.role}</p>
                </div>
                <ul className="space-y-2 text-[1rem] leading-snug">
                  {r.points.map((p) => (
                    <li key={p} className="flex gap-3">
                      <span className="mt-[0.55rem] h-px w-3 shrink-0 bg-signal" aria-hidden="true" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {/* the bus: what this role puts on the wire */}
              <div className="relative mt-6 overflow-hidden rounded-[4px] border border-rule bg-bg-3 py-2" aria-hidden="true">
                <div className="ticker flex w-max gap-3 group-hover:[animation-play-state:paused]">
                  {[...r.ships, ...r.ships, ...r.ships, ...r.ships].map((s, k) => (
                    <span key={k} className="mono flex shrink-0 items-center gap-2 text-[0.7rem] text-ink-2">
                      <span className="text-ink-3">TX {(0x100 + i * 0x40 + (k % r.ships.length)).toString(16).toUpperCase()}</span>
                      <span className="rounded-[3px] border border-rule-strong bg-bg-2 px-1.5 py-0.5 text-ink">{s}</span>
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>
      {bands.map((r) => (
        <PhotoBand key={r.org} r={r} />
      ))}
    </>
  );
}

/** A role told around one real photo, full bleed. The photo drifts slower than the page. */
function PhotoBand({ r }: { r: (typeof experience)[number] }) {
  const ph = r.photo!;
  return (
    <section aria-label={`${r.org}, ${r.role}`} className="xp-band relative isolate overflow-hidden bg-[var(--scope-bg)] text-white">
      <img
        src={ph.src}
        alt={ph.alt}
        width={ph.width}
        height={ph.height}
        loading="lazy"
        decoding="async"
        className="xp-photo absolute inset-0 h-full w-full object-cover"
      />
      <div className="xp-shade absolute inset-0" aria-hidden="true" />
      <div className="shell relative flex min-h-[min(92vh,52rem)] flex-col justify-end pb-12 pt-40 md:pb-16">
        <p className="flex items-center gap-2 text-[0.85rem] text-white/80">
          <span className="led" data-on={r.current} data-blink="true" aria-hidden="true" />
          <span className="mono tnum text-[0.75rem]">{r.period}</span>
          <span aria-hidden="true">/</span>
          {r.role}
        </p>
        <h3 className="display mt-3 text-[clamp(2.75rem,8.5vw,8rem)] text-white">
          {r.href ? (
            <a href={r.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-[var(--ch-uart)]">
              {r.org}
            </a>
          ) : (
            r.org
          )}
        </h3>
        <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end">
          <ul className="max-w-[52ch] space-y-2 text-[1.02rem] leading-snug text-white/90">
            {r.points.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="mt-[0.6rem] h-px w-3 shrink-0 bg-[var(--ch-uart)]" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
          <p className="mono text-[0.75rem] text-white/70 md:text-right">{ph.caption}</p>
        </div>
      </div>
    </section>
  );
}
