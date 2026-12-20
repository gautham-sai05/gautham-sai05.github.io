'use client';

import { useEffect, useRef } from 'react';

/**
 * One signal line down the page margin (wide screens only). It fills with
 * scroll progress and its head blips as it passes each section header.
 */
export function PageTrace() {
  const fill = useRef<HTMLSpanElement>(null);
  const head = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = matchMedia('(min-width: 1280px) and (prefers-reduced-motion: no-preference)');
    if (!mq.matches) return;
    let raf = 0;
    let last = '';
    const heads = () => Array.from(document.querySelectorAll<HTMLElement>('main [data-sr-head]'));
    let list = heads();
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, scrollY / max) : 0;
      const y = p * innerHeight;
      if (fill.current) fill.current.style.transform = `scaleY(${p})`;
      const h = head.current;
      if (!h) return;
      h.style.transform = `translate3d(0, ${y}px, 0)`;
      const near = list.find((el) => Math.abs(el.getBoundingClientRect().top - y) < 28);
      const id = near?.closest('section')?.id ?? '';
      if (id && id !== last) {
        h.dataset.blip = h.dataset.blip === 'a' ? 'b' : 'a';
      }
      last = id || last;
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const refresh = () => ((list = heads()), queue());
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', refresh);
    update();
    return () => {
      removeEventListener('scroll', queue);
      removeEventListener('resize', refresh);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="page-trace" aria-hidden="true">
      <span ref={fill} className="page-trace-fill" />
      <span ref={head} className="page-trace-head" />
    </div>
  );
}
