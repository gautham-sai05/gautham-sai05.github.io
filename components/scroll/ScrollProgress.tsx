'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { scrollEngine } from './engine';

type Tick = { id: string; n: string; title: string; at: number };

/**
 * Reading progress as a signal trace along the header's lower edge, with a
 * tick at the start of every numbered section. Passed ticks light up and the
 * current section's number and name ride at the right end.
 */
export function ScrollProgress() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement>(null);
  const [ticks, setTicks] = useState<Tick[]>([]);
  const [cur, setCur] = useState(-1);

  useEffect(() => {
    const read = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const list: Tick[] = [];
      document.querySelectorAll<HTMLElement>('main section[id]').forEach((s) => {
        const n = s.querySelector('[data-sr-head] p')?.textContent?.trim();
        const title = s.querySelector('[data-sr-title]')?.textContent?.trim();
        if (!n || !title) return;
        list.push({ id: s.id, n, title, at: Math.min(1, Math.max(0, (s.getBoundingClientRect().top + scrollY - 96) / max)) });
      });
      setTicks(list);
      return list;
    };
    let list = read();
    const ro = new ResizeObserver(() => (list = read()));
    ro.observe(document.body);
    let last = -2;
    const sub = scrollEngine.subscribe((s) => {
      const p = Math.min(1, s.y / s.docH);
      bar.current?.style.setProperty('--prog', p.toFixed(4));
      bar.current?.toggleAttribute('data-top', s.y < 8);
      let c = -1;
      for (let i = 0; i < list.length; i++) if (p >= list[i].at - 0.002) c = i;
      if (c !== last) setCur((last = c));
    });
    sub.setAwake(true);
    sub.setAwake(false);
    return () => {
      ro.disconnect();
      sub.off();
    };
  }, [pathname]);

  const now = ticks[cur];
  return (
    <div ref={bar} className="sr-progress" data-top="" aria-hidden="true">
      <span className="sr-progress-fill" />
      {ticks.map((t, i) => (
        <span key={t.id} className="sr-progress-tick" data-on={i <= cur || undefined} style={{ left: `${t.at * 100}%` }} />
      ))}
      {now ? (
        <span key={now.id} className="sr-progress-label mono">
          <span className="text-signal">{now.n.padStart(2, '0')}</span> {now.title}
        </span>
      ) : null}
    </div>
  );
}
