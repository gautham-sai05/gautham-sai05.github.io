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

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-row]'));
    const dots = rows.map((r) => r.querySelector<HTMLElement>('[data-dot]'));
    const rings = rows.map((r) => r.querySelector<HTMLElement>('[data-ring]'));
    const RANGE = 120;
    let centres: number[] = [];
    let origin = 0;
    let stale = true;
    let raf = 0;
    let y = 0;
    let active = false;
    let near = -1;
    const last = rows.map(() => -1);

    const measure = () => {
      const top = el.getBoundingClientRect().top;
      origin = top + window.scrollY;
      centres = dots.map((d) => (d ? d.getBoundingClientRect().top + d.offsetHeight / 2 - top : 0));
      stale = false;
    };
    const write = (i: number, v: number) => {
      const q = Math.round(v * 1000) / 1000;
      if (q === last[i]) return;
      last[i] = q;
      rows[i].style.setProperty('--p', String(q));
    };
    const setNear = (i: number) => {
      if (i === near) return;
      if (near >= 0) delete rows[near].dataset.near;
      if (i >= 0) rows[i].dataset.near = 'true';
      near = i;
    };
    const frame = () => {
      raf = 0;
      if (stale) measure();
      if (!active) return;
      const py = y + window.scrollY - origin;
      let best = -1;
      let bestD = RANGE;
      centres.forEach((c, i) => {
        const d = Math.abs(py - c);
        const t = Math.max(0, 1 - d / RANGE);
        write(i, t * t * (3 - 2 * t));
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      setNear(best);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      y = e.clientY;
      if (!active) {
        active = true;
        el.style.setProperty('--prox-dur', '120ms');
        el.style.setProperty('--prox-ease', 'cubic-bezier(0.2, 0.8, 0.2, 1)');
      }
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      el.style.setProperty('--prox-dur', '520ms');
      el.style.setProperty('--prox-ease', 'cubic-bezier(0.34, 1.56, 0.64, 1)');
      rows.forEach((_, i) => write(i, 0));
      setNear(-1);
    };
    const onDown = (e: PointerEvent) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-row]');
      const i = row ? rows.indexOf(row) : -1;
      const ring = i >= 0 ? rings[i] : null;
      if (!ring) return;
      ring.getAnimations().forEach((a) => a.cancel());
      ring.animate(
        [
          { transform: 'scale(1)', opacity: 0.9 },
          { transform: 'scale(3.2)', opacity: 0 },
        ],
        { duration: 440, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
      );
    };
    let settle = 0;
    const invalidate = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        stale = true;
      }, 140);
    };
    const onResize = () => {
      stale = true;
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('scroll', invalidate, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', invalidate);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(settle);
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
            <span className="mono tnum w-[3.6rem] shrink-0 pt-[0.2rem] text-right text-[0.75rem] text-ink-3 transition-colors duration-200 group-data-[near=true]/row:text-ink-2">{m.when}</span>
            <span
              aria-hidden="true"
              data-dot=""
              className={cn(
                'relative z-10 mt-[0.35rem] h-[0.7rem] w-[0.7rem] shrink-0 rounded-full border-2 border-rule-strong bg-bg [transition:background-color_300ms,border-color_300ms,box-shadow_300ms,transform_var(--prox-dur,300ms)_var(--prox-ease,ease)]',
                'group-data-[on=true]/row:border-signal group-data-[on=true]/row:bg-signal group-data-[on=true]/row:shadow-[0_0_0_4px_var(--signal-soft)]',
                m.upcoming && 'group-data-[on=true]/row:bg-bg',
              )}
              style={{ transform: 'scale(calc(1 + 0.6 * var(--p, 0)))' }}
            >
              <span
                data-ring=""
                className="pointer-events-none absolute -inset-[2px] rounded-full border border-signal opacity-0"
              />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold leading-snug transition-colors group-hover/row:text-signal group-data-[near=true]/row:text-signal">
                {m.title}
                {m.upcoming ? <span className="mono ml-2 align-middle text-[0.75rem] font-normal text-signal">upcoming</span> : null}
              </span>
              <span className="block text-[0.9375rem] leading-tight text-ink-3 transition-colors duration-200 group-hover/row:text-ink-2 group-data-[near=true]/row:text-ink-2">{m.detail}</span>
            </span>
          </>
        );
        return (
          <li key={i} data-row="" data-on="true" className="group/row relative">
            {m.href ? (
              <a href={m.href} target="_blank" rel="noopener noreferrer" className="flex gap-4 rounded-md py-1.5 pr-2">
                {body}
              </a>
            ) : (
              <div className="flex gap-4 py-1.5 pr-2">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
