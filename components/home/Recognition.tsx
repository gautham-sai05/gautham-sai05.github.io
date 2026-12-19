import { achievements, certifications, type Achievement } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import { Plate } from './recognition/Plate';
import { TagRail } from './recognition/TagRail';
import s from './recognition/recognition.module.css';

function PlateFace({ a, lead }: { a: Achievement; lead?: boolean }) {
  return (
    <div className={s.engraved}>
      <p className={cn('mono flex items-center justify-between gap-4 text-[0.68rem] uppercase tracking-[0.14em]', s.ink2)}>
        <span>Result</span>
        <span className="tnum">{a.year}</span>
      </p>
      <div className={cn(lead && 'md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-end md:gap-10')}>
        <div>
          <h4 className={cn('wide mt-3 font-[800] leading-[0.95] tracking-[-0.02em]', s.fill, lead ? 'text-[clamp(1.9rem,4.4vw,2.9rem)]' : 'text-[clamp(1.6rem,3vw,2rem)]')}>
            {a.place}
          </h4>
          <p className={cn('mt-3 font-[650] leading-tight', lead ? 'text-[1.2rem]' : 'text-[1.05rem]')}>{a.event}</p>
          <p className={cn('mt-1 text-[0.9rem] leading-snug', s.ink2)}>{a.at}</p>
        </div>
        {a.note ? (
          <div className="mt-5 md:mt-0">
            <div className={cn(s.cut, 'mb-3')} aria-hidden="true" />
            <p className={cn('mono text-[0.68rem] uppercase tracking-[0.14em]', s.ink2)}>Work</p>
            <p className="mt-1.5 max-w-[38ch] text-[0.95rem] leading-snug">{a.note}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Recognition() {
  const [lead, ...rest] = achievements;
  return (
    <Section id="recognition" n="7" title="Recognition" note="Competition results and certificates." hint="Tilt a plate, stamp a tag">
      <div className={s.board}>
        <h3 className={s.tape}>Competitions</h3>
        <ul className="mt-5 grid gap-5 md:grid-cols-2">
          <li className="md:col-span-2">
            <Plate max={3.5}>
              <PlateFace a={lead} lead />
            </Plate>
          </li>
          {rest.map((a, i) => (
            <li key={a.event}>
              <Plate delay={160 + i * 140}>
                <PlateFace a={a} />
              </Plate>
            </li>
          ))}
        </ul>

        <h3 className={cn(s.tape, 'mt-10 md:mt-12')}>Certificates</h3>
        <div className="mt-3">
          <TagRail items={certifications} />
        </div>
      </div>
    </Section>
  );
}
