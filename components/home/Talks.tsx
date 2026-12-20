import { talks } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { SwingBadge } from './SwingBadge';

// One band colour per talk, from the palette tokens.
const bands = {
  signal: { bg: 'var(--signal)', fg: 'var(--signal-ink)' },
  ink: { bg: 'var(--ink)', fg: 'var(--bg)' },
  copper: { bg: 'var(--copper)', fg: 'var(--bg)' },
  link: { bg: 'var(--link)', fg: 'var(--bg)' },
};


export function Talks() {
  return (
    <Section id="talks" n="4" title="Talks" note="Arsenal at Black Hat, a devroom at IndiaFOSS, and the bi0s meetup.">
      <ul className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 pt-2 [scrollbar-width:thin] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4">
        {talks.map((t, i) => {
          const band = bands[t.band];
          const card = (
            <article className="relative flex h-full flex-col overflow-hidden rounded-[6px] border border-rule-strong bg-bg-2 shadow-[var(--shadow-1)]">
              <div className="relative flex h-9 items-center justify-center">
                <span className="h-1.5 w-10 rounded-full border border-rule-strong bg-bg-3" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between px-4 py-2" style={{ background: band.bg, color: band.fg }}>
                <span className="wide text-[0.9375rem] font-[800] uppercase tracking-[0.08em]">{t.role}</span>
                <span className="mono text-[0.75rem]">{t.when}</span>
              </div>
              <div className="flex flex-1 flex-col px-4 pb-4 pt-4">
                <p className="text-[0.9375rem] font-semibold text-ink-2">{t.event}</p>
                <h3 className="wide mt-2 text-[1.375rem] font-[720] leading-[1.1] tracking-[-0.01em]">{t.title}</h3>
                <p className="mt-3 text-[0.9375rem] leading-snug text-ink-2">{t.blurb}</p>
                <div className="mt-auto pt-5 text-[0.9375rem] text-ink-3">
                  {t.coSpeakers ? <p>With {t.coSpeakers.join(', ')}</p> : null}
                  {t.place ? <p>{t.place}</p> : null}
                  {t.href ? (
                    <a href={t.href} target="_blank" rel="noopener noreferrer" className="ulink mt-1 inline-block text-ink">
                      Talk page
                    </a>
                  ) : null}
                </div>
              </div>
              {t.status === 'upcoming' ? (
                <span
                  className="mono pointer-events-none absolute bottom-4 right-4 rounded-[3px] border border-rule-strong px-1.5 py-0.5 text-[0.75rem] uppercase tracking-[0.1em] text-ink-2"
                  aria-label="Selected, upcoming"
                >
                  Selected
                </span>
              ) : null}
            </article>
          );
          return (
            <li key={t.event} className="w-[78%] shrink-0 snap-center sm:w-auto">
              <SwingBadge index={i}>{card}</SwingBadge>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
