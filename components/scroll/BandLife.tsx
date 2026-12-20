'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Keeps idle motion running only where it can be seen: marks each band
 * data-live while it is on screen (CSS pauses everything else), and moves the
 * instrument bands' lamp toward a fine pointer.
 */
export function BandLife() {
  const pathname = usePathname();
  useEffect(() => {
    const bands = [...document.querySelectorAll<HTMLElement>('.band, [data-live-watch]')];
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute('data-live', e.isIntersecting);
    });
    bands.forEach((b) => io.observe(b));

    const fine = matchMedia('(pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last: PointerEvent | null = null;
    const onMove = (ev: PointerEvent) => {
      last = ev;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const t = (last?.target as Element | null)?.closest?.<HTMLElement>('[data-band="instrument"]');
        if (!t || !last) return;
        const r = t.getBoundingClientRect();
        t.style.setProperty('--mx', `${last.clientX - r.left}px`);
        t.style.setProperty('--my', `${last.clientY - r.top}px`);
      });
    };
    if (fine) addEventListener('pointermove', onMove, { passive: true });
    return () => {
      io.disconnect();
      removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);
  return null;
}
