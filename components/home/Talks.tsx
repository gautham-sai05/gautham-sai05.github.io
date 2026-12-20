import { talks } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { SwingBadge } from './SwingBadge';

const bands = {
  signal: { bg: 'var(--signal)', fg: 'var(--signal-ink)' },
  ink: { bg: 'var(--ink)', fg: 'var(--bg)' },
  copper: { bg: 'var(--copper)', fg: 'var(--bg)' },
  link: { bg: 'var(--link)', fg: 'var(--bg)' },
};

export function Talks() {
  return (
    <Section className="bg-bg-3" id="talks" n="3" title="Talks" note="Arsenal at Black Hat, a devroom at IndiaFOSS, and the bi0s meetup." hint="Give a badge a nudge">
      <ul className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 pt-2 [scrollbar-width:thin] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4">
        {talks.map((t, i) => {
          const band = bands[t.band];
          const card = (
            <article className="relative flex h-full flex-col overflow-hidden rounded-[10px] border border-rule-strong bg-bg-2 shadow-[var(--shadow-2)]">
              <div className="relative flex h-9 items-center justify-center">
                <span className="h-2.5 w-14 rounded-full border border-rule-strong bg-bg" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between px-4 py-2" style={{ background: band.bg, color: band.fg }}>
                <span className="wide text-[0.8rem] font-[800] uppercase tracking-[0.08em]">{t.role}</span>
                <span className="mono text-[0.65rem]">{t.when}</span>
              </div>
              <div className="flex flex-1 flex-col px-4 pb-4 pt-4">
                <p className="text-[0.85rem] font-semibold text-ink-2">{t.event}</p>
                <h3 className="wide mt-2 text-[1.12rem] font-[750] leading-[1.15] tracking-[-0.01em]">{t.title}</h3>
                <p className="mt-3 text-[0.88rem] leading-snug text-ink-2">{t.blurb}</p>
                <div className="mt-auto pt-5 text-[0.8rem] text-ink-3">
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
                  className="wide pointer-events-none absolute bottom-4 right-4 rotate-[-8deg] rounded-[4px] border-2 border-signal px-2 py-0.5 text-[0.7rem] font-[800] uppercase tracking-[0.1em] text-signal"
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
