import { achievements, certifications } from '@/content/site';
import { Section } from '@/components/ui/Section';

export function Recognition() {
  return (
    <Section id="recognition" n="7" title="Recognition" note="Competitions and certificates.">
      <div className="grid gap-12 md:grid-cols-2">
        <div>
          <h3 className="text-[0.85rem] text-ink-3">Competitions</h3>
          <ul className="mt-2 border-t border-rule-strong">
            {achievements.map((a) => (
              <li key={a.event} className="group relative border-b border-rule py-4 pl-5">
                <span className="absolute left-0 top-[1.45rem] h-2 w-2 rounded-full border border-rule-strong transition-colors group-hover:border-signal group-hover:bg-signal" aria-hidden="true" />
                <p className="wide text-[1.2rem] font-[750] leading-tight">{a.place}</p>
                <p className="mt-0.5 text-[0.95rem] text-ink-2">{a.event}</p>
                {a.note ? <p className="mt-1 text-[0.85rem] text-ink-3">{a.note}</p> : null}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-[0.85rem] text-ink-3">Certificates</h3>
          <ul className="mt-2 border-t border-rule-strong">
            {certifications.map((c) => (
              <li key={c.name} className="group relative border-b border-rule py-4 pl-5">
                <span className="absolute left-0 top-[1.45rem] h-2 w-2 rounded-full border border-rule-strong transition-colors group-hover:border-signal group-hover:bg-signal" aria-hidden="true" />
                <p className="text-[1.05rem] font-semibold leading-tight">{c.name}</p>
                <p className="mt-0.5 text-[0.9rem] text-ink-2">{c.issuer}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
