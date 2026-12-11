import Link from 'next/link';
import { publication as pub } from '@/content/site';
import { Section } from '@/components/ui/Section';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { CopyButton } from './CopyButton';

export function Publication() {
  const cite = `${pub.authors.join(', ')}, "${pub.title}," in ${pub.venue}, ${pub.publisher}, ${pub.year}, doi: ${pub.doi}.`;
  return (
    <Section id="publication" n="5" title="Publication" note="Peer-reviewed, IEEE.">
      <article className="relative rounded-[8px] border border-rule-strong bg-bg-2 p-6 shadow-[var(--shadow-1)] md:p-9">
        <p className="mono text-[0.72rem] text-ink-3">
          IEEE IDCIoT {pub.year} <span className="text-signal">doi:{pub.doi}</span>
        </p>
        <h3 className="mt-3 max-w-[40ch] font-serif text-[clamp(1.35rem,2.4vw,1.9rem)] font-[600] leading-[1.2] tracking-[-0.01em]" style={{ fontFamily: 'var(--font-sans)', fontVariationSettings: "'wdth' 100" }}>
          {pub.title}
        </h3>
        <p className="mt-4 max-w-[70ch] text-[0.95rem] leading-relaxed text-ink-2">
          {pub.authors.map((a, i) => (
            <span key={a}>
              {a === pub.self ? <strong className="font-semibold text-ink">{a}</strong> : a}
              {i < pub.authors.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
        <p className="mt-2 max-w-[70ch] text-[0.9rem] italic text-ink-3">{pub.venue}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button href={pub.href} external icon={<Icon name="out" />}>
            Read on IEEE
          </Button>
          <CopyButton text={cite} label="Copy citation" />
          <Link href={`/projects/${pub.project}/`} className="ulink ml-1 text-[0.92rem] text-ink-2">
            The glove build
          </Link>
        </div>
      </article>
    </Section>
  );
}
