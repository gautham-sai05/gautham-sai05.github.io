'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Pins the work row and maps vertical scroll to a sideways move (transform only).
 * Off below 1080px, under reduced motion and before hydration: then the row is a
 * vertical list and nothing is hidden.
 */
export function WorkRail({ header, children }: { header: ReactNode; children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [pin, setPin] = useState(false);
  const [dist, setDist] = useState(0);

  useEffect(() => {
    const wide = matchMedia('(min-width: 1080px) and (min-height: 640px)');
    const rm = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPin(wide.matches && !rm.matches);
    sync();
    wide.addEventListener('change', sync);
    rm.addEventListener('change', sync);
    return () => {
      wide.removeEventListener('change', sync);
      rm.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    const o = outer.current;
    const t = track.current;
    if (!pin || !o || !t) {
      if (t) t.style.transform = '';
      return;
    }
    // Geometry is read once per resize, never per scroll frame.
    let top = 0;
    let range = 0;
    let d = 0;
    const measure = () => {
      d = Math.max(0, t.scrollWidth - t.clientWidth);
      setDist(d);
      top = o.getBoundingClientRect().top + scrollY;
      range = o.offsetHeight - innerHeight;
      tick();
    };
    let raf = 0;
    let on = false;
    const tick = () => {
      raf = 0;
      const p = range > 0 ? Math.min(1, Math.max(0, (scrollY - top) / range)) : 0;
      t.style.transform = `translate3d(${-p * d}px,0,0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    ro.observe(o);
    ro.observe(document.body);
    const onScroll = () => {
      if (on && !raf) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      onScroll();
    });
    io.observe(o);
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      ro.disconnect();
      io.disconnect();
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pin]);

  return (
    <div ref={outer} className="rail" data-pin={pin || undefined} style={pin ? { height: `calc(100vh + ${dist}px)` } : undefined}>
      <div className="rail-sticky">
        <div className="shell pt-16 md:pt-24">{header}</div>
        <div ref={track} className="rail-track shell" data-sr-stage="">
          {children}
        </div>
        {pin ? (
          <div className="shell">
            <div className="rail-meter" aria-hidden="true">
              <span ref={bar} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
