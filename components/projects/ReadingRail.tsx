'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

/** Thin scroll-progress line across the top of the viewport. */
export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px]">
      <div ref={bar} className="h-full origin-left bg-signal will-change-transform" style={{ transform: 'scaleX(0)' }} />
    </div>
  );
}

/** Sticky list of the page's sections; the one being read is lit. Wide screens only. */
export function SectionIndex({ items }: { items: { id: string; label: string }[] }) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.35;
      let id: string | null = null;
      for (const it of items) {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top <= line) id = it.id;
      }
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setCurrent(atEnd ? items[items.length - 1]?.id ?? id : id);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [items]);

  const go = (e: React.MouseEvent, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', `#${id}`);
  };

  return (
    <nav aria-label="On this page" className="sticky top-28 hidden lg:block">
      <ol className="border-l border-rule">
        {items.map((it, k) => {
          const on = current === it.id;
          return (
            <li key={it.id}>
              <a
                href={`#${it.id}`}
                onClick={(e) => go(e, it.id)}
                aria-current={on ? 'location' : undefined}
                className={cn(
                  'group relative flex min-h-9 items-baseline gap-3 py-1.5 pl-4 text-[0.9375rem] leading-snug transition-colors duration-200',
                  on ? 'text-ink' : 'text-ink-3 hover:text-ink',
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-px top-0 h-full w-[2px] origin-top bg-signal transition-transform duration-300 ease-out"
                  style={{ transform: on ? 'scaleY(1)' : 'scaleY(0)' }}
                />
                <span className={cn('mono tnum text-[0.75rem] transition-colors duration-200', on ? 'text-signal' : 'text-ink-3')}>
                  {String(k + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0">{it.label}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
