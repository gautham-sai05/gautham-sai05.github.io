import { bench } from '@/content/site';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { TheyyamBadge } from './TheyyamBadge';

export function Bench() {
  const [theyyam, ...rest] = bench;
  return (
    <div className="mt-24 border-t border-rule-strong pt-10">
      <h3 className="wide text-[1.5rem] font-[750] tracking-[-0.015em]">More from the bench</h3>
      <p className="mt-1 text-[0.95rem] text-ink-2">Side builds and research on GitHub.</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
        <Reveal>
          <TheyyamBadge />
        </Reveal>
        <div>
          <BenchRow item={theyyam} big />
          <ul className="mt-6 border-t border-rule">
            {rest.map((b) => (
              <li key={b.name} className="border-b border-rule">
                <BenchRow item={b} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function BenchRow({ item, big }: { item: (typeof bench)[number]; big?: boolean }) {
  const inner = (
    <>
      <span className="flex items-baseline gap-3">
        <span className={big ? 'wide text-[1.35rem] font-[750]' : 'text-[1.05rem] font-semibold'}>{item.name}</span>
        {item.role ? <span className="text-[0.8rem] text-ink-3">{item.role}</span> : null}
        {item.href ? <Icon name="out" size={14} className="ml-auto shrink-0 text-ink-3 transition-[color,transform] group-hover/b:-translate-y-0.5 group-hover/b:translate-x-0.5 group-hover/b:text-signal" /> : null}
      </span>
      <span className="mt-1 block max-w-[52ch] text-[0.95rem] leading-snug text-ink-2">{item.line}</span>
      <span className="mt-2 flex flex-wrap gap-1.5">
        {item.tags.map((t) => (
          <Tag key={t}>{t}</Tag>
        ))}
      </span>
    </>
  );
  return item.href ? (
    <a href={item.href} target="_blank" rel="noopener noreferrer" className="group/b block py-4 transition-colors hover:text-signal">
      {inner}
    </a>
  ) : (
    <div className="py-4">{inner}</div>
  );
}
