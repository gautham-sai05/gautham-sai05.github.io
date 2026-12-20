import { achievements, certifications } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { PublicationRow } from './Publication';

export function Recognition() {
  return (
    <Section id="recognition" n="6" title="Publication and recognition">
      <PublicationRow />
      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <h3 className="sub-head">Competitions</h3>
          <ul className="border-t border-rule-strong">
            {achievements.map((a) => (
              <li key={a.event} className="draw-row grid gap-x-6 gap-y-1 border-b border-rule py-5 sm:grid-cols-[4rem_minmax(0,1fr)]">
                <span className="mono pt-1 text-[0.75rem] text-ink-3">{a.year}</span>
                <div>
                  <p className="h3-title">{a.place}</p>
                  <p className="mt-2 text-[1.0625rem] font-semibold">
                    {a.event} <span className="font-normal text-ink-2">· {a.at}</span>
                  </p>
                  {a.note ? <p className="mt-1 max-w-[52ch] text-[0.9375rem] leading-snug text-ink-2">{a.note}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="sub-head">Certificates</h3>
          <ul className="border-t border-rule-strong">
            {certifications.map((c) => (
              <li key={c.name} className="draw-row grid grid-cols-[4rem_minmax(0,1fr)] gap-x-6 border-b border-rule py-4">
                <span className="mono pt-0.5 text-[0.75rem] text-ink-3">{c.year}</span>
                <div>
                  <p className="text-[1.0625rem] font-semibold">{c.name}</p>
                  <p className="text-[0.9375rem] text-ink-2">{c.issuer}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
