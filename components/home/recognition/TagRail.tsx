'use client';

import { useEffect, useRef, useState } from 'react';
import type { Certification } from '@/content/site';
import { cn } from '@/lib/cn';
import s from './recognition.module.css';

type Mark = { id: number; r: number; dx: number; dy: number; land: boolean };

/** Resting angles, so the tags do not hang like a template. */
const REST = [-1.6, 1.2, -0.8];
const FIRST: Omit<Mark, 'id' | 'land'>[] = [
  { r: -9, dx: 0, dy: 0 },
  { r: -5, dx: -2, dy: 1 },
  { r: -11, dx: 1, dy: -1 },
];
const KEEP = 3;

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Certificate tags hung on pegs. Each one carries an "issued" stamp that lands
 * when the row comes into view. Click, tap, Enter or Space stamps it again;
 * older impressions fade behind the new one. A mouse sets the tag swinging.
 */
export function TagRail({ items }: { items: Certification[] }) {
  const [marks, setMarks] = useState<Mark[][]>(() => items.map((_, i) => [{ id: 0, land: false, ...FIRST[i % FIRST.length] }]));
  const [pending, setPending] = useState(true);
  const [hits, setHits] = useState<('a' | 'b' | '')[]>(() => items.map(() => ''));
  const row = useRef<HTMLUListElement>(null);
  const hangs = useRef<(HTMLDivElement | null)[]>([]);
  const seq = useRef(1);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setMarks((m) => m.map((list) => list.map((k) => ({ ...k, land: true }))));
        setPending(false);
        if (!still()) {
          // each tag dips as its stamp lands
          items.forEach((_, i) => {
            timers.current.push(window.setTimeout(() => setHits((h) => h.map((v, j) => (j === i ? 'a' : v))), 290 + i * 220));
          });
        }
      },
      { rootMargin: '0px 0px -25% 0px' },
    );
    io.observe(el);
    const t = timers.current;
    return () => {
      io.disconnect();
      t.forEach(clearTimeout);
    };
  }, [items]);

  const stamp = (i: number) => {
    const r = -14 + Math.random() * 12;
    const dx = Math.round((Math.random() - 0.5) * 14);
    const dy = Math.round((Math.random() - 0.5) * 6);
    setPending(false);
    setMarks((m) => m.map((list, j) => (j === i ? [...list, { id: seq.current++, r, dx, dy, land: true }].slice(-KEEP) : list)));
    setHits((h) => h.map((v, j) => (j === i ? (v === 'a' ? 'b' : 'a') : v)));
  };

  const swing = (i: number, deg: number, fast: boolean) => {
    const el = hangs.current[i];
    if (!el) return;
    el.dataset.fast = String(fast);
    el.style.transform = `rotate(${(REST[i % REST.length] + deg).toFixed(2)}deg)`;
  };

  return (
    <ul ref={row} className="grid gap-x-5 gap-y-6 sm:grid-cols-3">
      {items.map((c, i) => {
        const list = marks[i];
        return (
          <li
            key={c.name}
            className={s.tagCell}
            onPointerMove={(e) => {
              if (e.pointerType !== 'mouse' || still()) return;
              const r = e.currentTarget.getBoundingClientRect();
              swing(i, -((e.clientX - r.left) / r.width - 0.5) * 7, true);
            }}
            onPointerLeave={() => !still() && swing(i, 0, false)}
          >
            <span className={s.peg} aria-hidden="true" />
            <div
              ref={(n) => {
                hangs.current[i] = n;
              }}
              className={s.hang}
              style={{ transform: `rotate(${REST[i % REST.length]}deg)` }}
            >
              <div className={s.jolt} data-hit={hits[i]}>
                <div className={s.tagShadow}>
                  <div className={s.tag}>
                    <span className={s.eyelet} aria-hidden="true" />
                    <p className={cn('mono text-[0.66rem] uppercase tracking-[0.14em]', s.paperInk3)}>Certificate</p>
                    <h4 className="wide mt-1.5 text-[1.08rem] font-[750] leading-[1.15] tracking-[-0.01em]">{c.name}</h4>
                    <p className={cn('mt-1.5 text-[0.88rem] leading-snug', s.paperInk2)}>{c.issuer}</p>
                    <div className={cn(s.perf, 'mt-4')} aria-hidden="true" />
                    <div className={s.stub}>
                      <p className={cn('mono tnum text-[0.7rem]', s.paperInk3)}>
                        <span className="sr-only">Year </span>
                        {c.year}
                      </p>
                      {list.map((k, n) => (
                        <span
                          key={k.id}
                          aria-hidden="true"
                          className={s.stamp}
                          data-pending={pending ? 'true' : 'false'}
                          data-land={k.land ? 'true' : 'false'}
                          data-old={n < list.length - 1 ? 'true' : 'false'}
                          style={{
                            ['--r' as string]: `${k.r.toFixed(1)}deg`,
                            ['--dx' as string]: `${k.dx}px`,
                            ['--dy' as string]: `${k.dy}px`,
                            ['--d' as string]: k.id === 0 ? `${120 + i * 220}ms` : '0ms',
                          }}
                        >
                          <span className={s.stampBig}>Issued</span>
                          <span className={s.stampSmall}>{c.year}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <button type="button" className={s.hit} onClick={() => stamp(i)} aria-label={`Stamp the ${c.name} tag`} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
