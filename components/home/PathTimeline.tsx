'use client';

import { useEffect, useRef } from 'react';
import type { Milestone } from '@/content/site';
import { cn } from '@/lib/cn';

/**
 * The path, as a signal travelling down a wire: the line fills as you scroll
 * and each milestone's LED switches on when the signal reaches it.
 */
export function PathTimeline({ items }: { items: Milestone[] }) {
  const wrap = useRef<HTMLOListElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const rail = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const line = fill.current;
    const track = rail.current;
    if (!el || !line || !track) return;
    const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-row]'));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      line.style.transform = 'scaleY(1)';
      rows.forEach((r) => (r.dataset.on = 'true'));
      return;
    }
    let raf = 0;
    let visible = false;
    const dots = rows.map((r) => r.querySelector<HTMLElement>('[data-dot]'));
    const centre = (i: number, top: number) => {
      const d = dots[i];
      return d ? d.getBoundingClientRect().top + d.offsetHeight / 2 - top : 0;
    };
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const first = centre(0, r.top);
      const last = centre(rows.length - 1, r.top);
      const span = Math.max(1, last - first);
      const reach = window.innerHeight * 0.62 - r.top;
      const p = Math.max(0, Math.min(1, (reach - first) / span));
      track.style.top = line.style.top = `${first}px`;
      track.style.height = line.style.height = `${span}px`;
      line.style.transform = `scaleY(${p})`;
      rows.forEach((row, i) => (row.dataset.on = String(centre(i, r.top) <= first + p * span + 0.5)));
    };
    const queue = () => {
      if (visible && !raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      queue();
    });
    io.observe(el);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <ol ref={wrap} className="relative" aria-label="Path so far">
      <span ref={rail} aria-hidden="true" className="absolute bottom-3 left-[calc(4.95rem-0.5px)] top-3 w-px bg-rule" />
      <span
        ref={fill}
        aria-hidden="true"
        className="absolute bottom-3 left-[calc(4.95rem-1px)] top-3 w-[2px] origin-top bg-signal"
        style={{ transform: 'scaleY(1)' }}
      />
      {items.map((m, i) => {
        const body = (
          <>
            <span className="mono tnum w-[3.6rem] shrink-0 pt-[0.2rem] text-right text-[0.75rem] text-ink-3">{m.when}</span>
            <span
              aria-hidden="true"
              data-dot=""
              className={cn(
                'relative z-10 mt-[0.35rem] h-[0.7rem] w-[0.7rem] shrink-0 rounded-full border-2 border-rule-strong bg-bg transition-[background-color,border-color,box-shadow] duration-300',
                'group-data-[on=true]/row:border-signal group-data-[on=true]/row:bg-signal group-data-[on=true]/row:shadow-[0_0_0_4px_var(--signal-soft)]',
                m.upcoming && 'group-data-[on=true]/row:bg-bg',
              )}
            />
            <span className="min-w-0">
              <span className="block font-semibold leading-snug transition-colors group-hover/row:text-signal">
                {m.title}
                {m.upcoming ? <span className="mono ml-2 align-middle text-[0.75rem] font-normal text-signal">upcoming</span> : null}
              </span>
              <span className="block text-[0.9375rem] leading-snug text-ink-2">{m.detail}</span>
            </span>
          </>
        );
        return (
          <li key={i} data-row="" data-on="true" className="group/row relative">
            {m.href ? (
              <a href={m.href} target="_blank" rel="noopener noreferrer" className="flex gap-4 rounded-md py-2.5 pr-2">
                {body}
              </a>
            ) : (
              <div className="flex gap-4 py-2.5 pr-2">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
